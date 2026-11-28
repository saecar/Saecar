<?php

namespace App\Services;

use App\Enums\ProjectCategory;
use App\Enums\SyncStatus;
use App\Enums\SyncTriggerSource;
use App\Models\GithubSyncLog;
use App\Models\Project;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class GithubSyncService
{
    public function __construct(
        private AuditLogService $auditLogService,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public function syncFromAutomationStudio(array $payload, ?string $ipAddress = null): Project
    {
        $slug = $this->sanitizeSlug((string) ($payload['slug'] ?? $payload['title'] ?? ''));
        $existing = Project::query()->where('slug', $slug)->first();
        $forceOverwrite = (bool) ($payload['force_overwrite'] ?? false);

        $category = $this->resolveCategory(
            rawCategory: is_string($payload['category'] ?? null) ? $payload['category'] : null,
            topics: is_array($payload['stacks'] ?? null) ? $payload['stacks'] : [],
            name: (string) ($payload['title'] ?? $slug),
        );

        $incomingAttributes = [
            'title' => (string) $payload['title'],
            'slug' => $slug,
            'description' => $payload['description'] ?? null,
            'content' => $payload['content'] ?? null,
            'thumbnail' => $existing !== null ? $existing->thumbnail : ($payload['thumbnail'] ?? null),
            'image_path' => $payload['image_path'] ?? null,
            'link_demo' => $payload['link_demo'] ?? null,
            'link_github' => $payload['link_github'] ?? null,
            'stacks' => $this->normalizeStacks($payload['stacks'] ?? []),
            'category' => $category,
            'is_show' => (bool) ($payload['is_show'] ?? true),
            'is_featured' => (bool) ($payload['is_featured'] ?? ($existing !== null ? $existing->is_featured : false)),
            'auto_generated' => true,
            'source_repo' => $payload['source_repo'] ?? $existing?->source_repo,
            'last_synced_at' => now(),
        ];

        $project = $this->upsertRespectingLock($existing, $incomingAttributes, $forceOverwrite);

        GithubSyncLog::query()->create([
            'project_id' => $project->id,
            'trigger_source' => SyncTriggerSource::Studio,
            'event_type' => 'studio.push',
            'repo_full_name' => $project->source_repo,
            'status' => SyncStatus::Success,
            'payload_summary' => [
                'slug' => $project->slug,
                'category' => $project->category->value,
                'custom_locked' => $project->is_custom_locked && ! $forceOverwrite,
            ],
            'processed_at' => now(),
        ]);

        $this->auditLogService->record(
            action: 'studio.project_synced',
            targetType: 'project',
            targetSlug: $project->slug,
            actor: 'portfolio-automation-studio',
            ipAddress: $ipAddress,
            metadata: ['category' => $project->category->value],
        );

        return $project;
    }

    public function syncRepositoryFromGithub(
        string $repoFullName,
        SyncTriggerSource $triggerSource = SyncTriggerSource::Webhook,
        ?string $deliveryId = null,
        ?string $eventType = null,
        bool $requirePortfolioTopic = true,
    ): ?Project {
        try {
            $repoResponse = $this->githubClient()->get("/repos/{$repoFullName}");

            if ($repoResponse->failed()) {
                $this->recordLog(
                    projectId: null,
                    deliveryId: $deliveryId,
                    triggerSource: $triggerSource,
                    eventType: $eventType,
                    repoFullName: $repoFullName,
                    status: SyncStatus::Failed,
                    errorMessage: "GitHub API mengembalikan HTTP {$repoResponse->status()}",
                );

                return null;
            }

            /** @var array<string, mixed> $repo */
            $repo = $repoResponse->json();
            /** @var array<int, string> $topics */
            $topics = is_array($repo['topics'] ?? null) ? $repo['topics'] : [];

            if ($requirePortfolioTopic && ! in_array('portfolio', $topics, true)) {
                $this->recordLog(
                    projectId: null,
                    deliveryId: $deliveryId,
                    triggerSource: $triggerSource,
                    eventType: $eventType,
                    repoFullName: $repoFullName,
                    status: SyncStatus::Skipped,
                    errorMessage: "Repositori tidak memiliki topic 'portfolio'.",
                );

                return null;
            }

            $repoName = (string) ($repo['name'] ?? Str::after($repoFullName, '/'));
            $slug = $this->sanitizeSlug($repoName);
            $readmeMarkdown = $this->fetchReadme($repoFullName);
            $packageJson = $this->fetchPackageJson($repoFullName);
            $portfolioMeta = $this->fetchPortfolioMeta($repoFullName);
            $languages = $this->fetchLanguages($repoFullName);

            $stacks = $this->mergeStacks(
                is_array($portfolioMeta['stacks'] ?? null) ? $portfolioMeta['stacks'] : [],
                $languages,
                $packageJson,
            );

            $category = $this->resolveCategory(
                rawCategory: is_string($portfolioMeta['category'] ?? null) ? $portfolioMeta['category'] : null,
                topics: $topics,
                name: $repoName,
                packageJson: $packageJson,
            );

            $existing = Project::query()
                ->where('github_repo_id', $repo['id'] ?? 0)
                ->orWhere('slug', $slug)
                ->first();

            $portfolioImagePath = $portfolioMeta['image_path'] ?? null;
            $portfolioThumbnail = $portfolioMeta['thumbnail'] ?? null;

            $incomingAttributes = [
                'title' => (string) ($portfolioMeta['title'] ?? Str::headline($repoName)),
                'slug' => $slug,
                'description' => $portfolioMeta['description'] ?? ($repo['description'] ?? null),
                'content' => $readmeMarkdown,
                'link_demo' => $portfolioMeta['link_demo'] ?? ($repo['homepage'] ?: null),
                'link_github' => $repo['html_url'] ?? "https://github.com/{$repoFullName}",
                'stacks' => $stacks,
                'category' => $category,
                'is_show' => true,
                'auto_generated' => true,
                'source_repo' => $repoFullName,
                'github_repo_id' => isset($repo['id']) ? (int) $repo['id'] : null,
                'stars_count' => (int) ($repo['stargazers_count'] ?? 0),
                'last_synced_at' => now(),
                // Pertahankan thumbnail manual yang sudah diisi pengguna (is_custom_locked)
                'thumbnail' => ($existing && $existing->is_custom_locked && ! isset($portfolioMeta['thumbnail']))
                    ? $existing->thumbnail
                    : ($portfolioThumbnail ?? $existing?->thumbnail),
                // Only set image_path from portfolio meta if project is not custom-locked
                // (manual uploads in admin should be preserved)
                'image_path' => ($existing && $existing->is_custom_locked && ! isset($portfolioMeta['image_path']))
                    ? $existing->image_path
                    : ($portfolioImagePath ?? null),
            ];

            $project = $this->upsertRespectingLock($existing, $incomingAttributes, false);

            $this->recordLog(
                projectId: $project->id,
                deliveryId: $deliveryId,
                triggerSource: $triggerSource,
                eventType: $eventType,
                repoFullName: $repoFullName,
                status: SyncStatus::Success,
                payloadSummary: [
                    'slug' => $project->slug,
                    'stars_count' => $project->stars_count,
                    'custom_locked' => $project->is_custom_locked,
                ],
            );

            return $project;
        } catch (Throwable $exception) {
            $this->recordLog(
                projectId: null,
                deliveryId: $deliveryId,
                triggerSource: $triggerSource,
                eventType: $eventType,
                repoFullName: $repoFullName,
                status: SyncStatus::Failed,
                errorMessage: $exception->getMessage(),
            );

            throw $exception;
        }
    }

    /**
     * @return array<int, string>
     */
    public function fetchPortfolioRepositoriesForOwner(): array
    {
        $token = config('services.github.token');
        $username = config('services.github.username');

        $endpoint = is_string($token) && $token !== ''
            ? '/user/repos'
            : "/users/{$username}/repos";

        $response = $this->githubClient()->get($endpoint, [
            'per_page' => 100,
            'sort' => 'updated',
            'affiliation' => 'owner',
        ]);

        if ($response->failed()) {
            return [];
        }

        /** @var array<int, array<string, mixed>> $repos */
        $repos = $response->json() ?? [];

        return collect($repos)
            ->filter(function (array $repo): bool {
                $topics = is_array($repo['topics'] ?? null) ? $repo['topics'] : [];

                return in_array('portfolio', $topics, true) && isset($repo['full_name']);
            })
            ->map(static fn (array $repo): string => (string) $repo['full_name'])
            ->values()
            ->all();
    }

    public function sanitizeSlug(string $value): string
    {
        $slug = Str::slug($value);

        return $slug !== '' ? Str::limit($slug, 60, '') : 'project-'.now()->timestamp;
    }

    /**
     * @param  array<string, mixed>  $incoming
     */
    private function upsertRespectingLock(?Project $existing, array $incoming, bool $forceOverwrite): Project
    {
        if ($existing === null) {
            return Project::query()->create($incoming);
        }

        if ($existing->is_custom_locked && ! $forceOverwrite) {
            $existing->update([
                'github_repo_id' => $incoming['github_repo_id'] ?? $existing->github_repo_id,
                'source_repo' => $incoming['source_repo'] ?? $existing->source_repo,
                'link_github' => $incoming['link_github'] ?? $existing->link_github,
                'stars_count' => $incoming['stars_count'] ?? $existing->stars_count,
                'last_synced_at' => now(),
            ]);

            return $existing->fresh() ?? $existing;
        }

        $existing->update($incoming);

        return $existing->fresh() ?? $existing;
    }

    /**
     * @param  array<int, string>  $topics
     * @param  array<string, mixed>|null  $packageJson
     */
    private function resolveCategory(
        ?string $rawCategory,
        array $topics,
        string $name,
        ?array $packageJson = null,
    ): ProjectCategory {
        if ($rawCategory !== null) {
            $matched = ProjectCategory::tryFrom(Str::lower($rawCategory));
            if ($matched !== null) {
                return $matched;
            }
        }

        $normalizedTopics = array_map(static fn (string $t): string => Str::lower($t), $topics);
        $lowerName = Str::lower($name);

        if (in_array('iot', $normalizedTopics, true) || Str::contains($lowerName, ['esp32', 'arduino', 'iot', 'rfid'])) {
            return ProjectCategory::Iot;
        }

        if (in_array('game', $normalizedTopics, true) || Str::contains($lowerName, ['game', 'unity', 'godot'])) {
            return ProjectCategory::Game;
        }

        $deps = array_keys(array_merge(
            is_array($packageJson['dependencies'] ?? null) ? $packageJson['dependencies'] : [],
            is_array($packageJson['devDependencies'] ?? null) ? $packageJson['devDependencies'] : [],
        ));

        if (in_array('web-backend', $normalizedTopics, true)) {
            return ProjectCategory::WebBackend;
        }

        if (in_array('web-frontend', $normalizedTopics, true)) {
            return ProjectCategory::WebFrontend;
        }

        if (in_array('web-fullstack', $normalizedTopics, true) || in_array('laravel', $normalizedTopics, true)) {
            return ProjectCategory::WebFullstack;
        }

        if (in_array('express', $deps, true) || in_array('fastify', $deps, true)) {
            return ProjectCategory::WebBackend;
        }

        if (in_array('react', $deps, true) || in_array('next', $deps, true)) {
            return ProjectCategory::WebFullstack;
        }

        return ProjectCategory::Web;
    }

    private function githubClient(): PendingRequest
    {
        $client = Http::baseUrl('https://api.github.com')
            ->connectTimeout(5)
            ->timeout(15)
            ->accept('application/vnd.github+json')
            ->withHeaders([
                'User-Agent' => 'Saecar-Portfolio-Backend',
            ]);

        $token = config('services.github.token');
        if (is_string($token) && $token !== '') {
            $client = $client->withToken($token);
        }

        return $client;
    }

    private function fetchReadme(string $repoFullName): ?string
    {
        $response = $this->githubClient()->get("/repos/{$repoFullName}/readme");
        if ($response->failed()) {
            return null;
        }

        $encoded = $response->json('content');
        if (! is_string($encoded) || $encoded === '') {
            return null;
        }

        $decoded = base64_decode($encoded, true);

        return $decoded !== false ? $decoded : null;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function fetchPackageJson(string $repoFullName): ?array
    {
        return $this->fetchJsonContentFile($repoFullName, 'package.json');
    }

    /**
     * @return array<string, mixed>|null
     */
    private function fetchPortfolioMeta(string $repoFullName): ?array
    {
        return $this->fetchJsonContentFile($repoFullName, '.portfolio.json');
    }

    /**
     * @return array<string, mixed>|null
     */
    private function fetchJsonContentFile(string $repoFullName, string $path): ?array
    {
        $response = $this->githubClient()->get("/repos/{$repoFullName}/contents/{$path}");
        if ($response->failed()) {
            return null;
        }

        $encoded = $response->json('content');
        if (! is_string($encoded) || $encoded === '') {
            return null;
        }

        $decoded = base64_decode($encoded, true);
        if ($decoded === false) {
            return null;
        }

        $parsed = json_decode($decoded, true);

        return is_array($parsed) ? $parsed : null;
    }

    /**
     * @return array<int, string>
     */
    private function fetchLanguages(string $repoFullName): array
    {
        $response = $this->githubClient()->get("/repos/{$repoFullName}/languages");
        if ($response->failed()) {
            return [];
        }

        $data = $response->json();

        return is_array($data) ? array_keys($data) : [];
    }

    /**
     * @param  array<int, mixed>  $metaStacks
     * @param  array<int, string>  $languages
     * @param  array<string, mixed>|null  $packageJson
     * @return array<int, string>
     */
    private function mergeStacks(array $metaStacks, array $languages, ?array $packageJson): array
    {
        if ($metaStacks !== []) {
            return $this->normalizeStacks($metaStacks);
        }

        $deps = is_array($packageJson['dependencies'] ?? null)
            ? array_keys($packageJson['dependencies'])
            : [];

        return $this->normalizeStacks(array_merge($languages, array_slice($deps, 0, 8)));
    }

    /**
     * @return array<int, string>
     */
    private function normalizeStacks(mixed $stacks): array
    {
        if (! is_array($stacks)) {
            return [];
        }

        return collect($stacks)
            ->map(static fn (mixed $item): string => trim((string) $item))
            ->filter(static fn (string $item): bool => $item !== '')
            ->unique()
            ->take(20)
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>|null  $payloadSummary
     */
    private function recordLog(
        ?int $projectId,
        ?string $deliveryId,
        SyncTriggerSource $triggerSource,
        ?string $eventType,
        ?string $repoFullName,
        SyncStatus $status,
        ?array $payloadSummary = null,
        ?string $errorMessage = null,
    ): void {
        if ($deliveryId !== null && GithubSyncLog::query()->where('delivery_id', $deliveryId)->exists()) {
            return;
        }

        GithubSyncLog::query()->create([
            'project_id' => $projectId,
            'delivery_id' => $deliveryId,
            'trigger_source' => $triggerSource,
            'event_type' => $eventType,
            'repo_full_name' => $repoFullName,
            'status' => $status,
            'payload_summary' => $payloadSummary,
            'error_message' => $errorMessage,
            'processed_at' => now(),
        ]);
    }

    /**
     * Ambil data kontribusi tahunan GitHub (52 minggu) dan cache selama 30 menit bila sukses.
     *
     * @return array<int, array{date: string, count: int}>
     */
    public function fetchContributionCalendar(string $username): array
    {
        $cleanUsername = trim($username);
        if ($cleanUsername === '') {
            return [];
        }

        $cacheKey = 'github.contributions.'.Str::lower($cleanUsername);

        /** @var mixed $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached) && $cached !== []) {
            return $cached;
        }

        $days = $this->fetchContributionCalendarFromGraphql($cleanUsername);
        if ($days === []) {
            $days = $this->fetchContributionCalendarFromPublicPage($cleanUsername);
        }

        if ($days !== []) {
            Cache::put($cacheKey, $days, now()->addMinutes(30));
        }

        return $days;
    }

    /**
     * @return array<int, array{date: string, count: int}>
     */
    private function fetchContributionCalendarFromGraphql(string $username): array
    {
        $token = config('services.github.token');
        if (! is_string($token) || $token === '') {
            return [];
        }

        try {
            $response = $this->githubClient()
                ->connectTimeout(3)
                ->timeout(6)
                ->post('/graphql', [
                    'query' => 'query ($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }',
                    'variables' => ['login' => $username],
                ]);

            if ($response->failed()) {
                return [];
            }

            /** @var mixed $weeks */
            $weeks = $response->json('data.user.contributionsCollection.contributionCalendar.weeks');
            if (! is_array($weeks)) {
                return [];
            }

            $days = [];
            foreach ($weeks as $week) {
                if (! is_array($week) || ! is_array($week['contributionDays'] ?? null)) {
                    continue;
                }

                foreach ($week['contributionDays'] as $day) {
                    if (! is_array($day) || ! is_string($day['date'] ?? null)) {
                        continue;
                    }

                    $days[] = [
                        'date' => $day['date'],
                        'count' => max(0, (int) ($day['contributionCount'] ?? 0)),
                    ];
                }
            }

            return $days;
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * @return array<int, array{date: string, count: int}>
     */
    private function fetchContributionCalendarFromPublicPage(string $username): array
    {
        try {
            $response = Http::connectTimeout(3)
                ->timeout(6)
                ->withHeaders([
                    'User-Agent' => 'Saecar-Portfolio-Backend',
                    'Accept' => 'text/html',
                ])
                ->get("https://github.com/users/{$username}/contributions");

            if ($response->failed()) {
                return [];
            }

            $html = $response->body();
            if ($html === '') {
                return [];
            }

            $tooltipCounts = [];
            if (preg_match_all('/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/i', $html, $tipMatches, PREG_SET_ORDER) !== false) {
                foreach ($tipMatches as $tipMatch) {
                    $label = trim(str_replace(',', '', $tipMatch[2]));
                    $tooltipCounts[$tipMatch[1]] = preg_match('/^(\d+)\s+contribution/i', $label, $countMatch) === 1
                        ? (int) $countMatch[1]
                        : 0;
                }
            }

            $days = [];
            if (preg_match_all('/<td\b[^>]*>/i', $html, $tdMatches) !== false) {
                foreach ($tdMatches[0] as $tag) {
                    if (
                        preg_match('/\bdata-date="(\d{4}-\d{2}-\d{2})"/i', $tag, $dateMatch) !== 1 ||
                        preg_match('/\bid="([^"]+)"/i', $tag, $idMatch) !== 1
                    ) {
                        continue;
                    }

                    $days[] = [
                        'date' => $dateMatch[1],
                        'count' => $tooltipCounts[$idMatch[1]] ?? 0,
                    ];
                }
            }

            usort(
                $days,
                static fn (array $left, array $right): int => strcmp($left['date'], $right['date']),
            );

            return $days;
        } catch (Throwable) {
            return [];
        }
    }
}
