<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\SyncTriggerSource;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreProjectRequest;
use App\Http\Requests\Admin\UpdateProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Jobs\SyncGithubRepositoryJob;
use App\Models\GithubSyncLog;
use App\Models\Project;
use App\Services\AuditLogService;
use App\Services\GithubSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        $projects = Project::query()
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ProjectResource::collection($projects);
    }

    public function store(
        StoreProjectRequest $request,
        GithubSyncService $syncService,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $validated = $request->validated();
        $slug = $syncService->sanitizeSlug((string) ($validated['slug'] ?? $validated['title']));

        if (Project::query()->where('slug', $slug)->exists()) {
            $slug = "{$slug}-".Str::lower(Str::random(4));
        }

        $imagePath = $validated['image_path'] ?? null;
        if ($request->hasFile('image')) {
            /** @var UploadedFile $file */
            $file = $request->file('image');
            $stored = $file->store('projects', 'public');
            if ($stored !== false) {
                $imagePath = $stored;
            }
        }

        $project = Project::query()->create([
            ...$validated,
            'slug' => $slug,
            'image_path' => $imagePath,
            'is_custom_locked' => (bool) ($validated['is_custom_locked'] ?? true),
        ]);

        $auditLogService->record(
            action: 'admin.project_created',
            user: $request->user(),
            targetType: 'project',
            targetSlug: $project->slug,
            ipAddress: $request->ip(),
        );

        return response()->json([
            'data' => ProjectResource::make($project),
        ], 201);
    }

    public function update(
        UpdateProjectRequest $request,
        Project $project,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $validated = $request->validated();

        if ($request->hasFile('image')) {
            /** @var UploadedFile $file */
            $file = $request->file('image');
            $stored = $file->store('projects', 'public');
            if ($stored !== false) {
                if (is_string($project->image_path) && ! str_starts_with($project->image_path, 'http')) {
                    Storage::disk('public')->delete($project->image_path);
                }
                $validated['image_path'] = $stored;
            }
        }

        $project->update($validated);

        $auditLogService->record(
            action: 'admin.project_updated',
            user: $request->user(),
            targetType: 'project',
            targetSlug: $project->slug,
            ipAddress: $request->ip(),
        );

        return response()->json([
            'data' => ProjectResource::make($project->fresh()),
        ]);
    }

    public function destroy(
        Request $request,
        Project $project,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $slug = $project->slug;

        if (is_string($project->image_path) && ! str_starts_with($project->image_path, 'http')) {
            Storage::disk('public')->delete($project->image_path);
        }

        $project->delete();

        $auditLogService->record(
            action: 'admin.project_deleted',
            user: $request->user(),
            targetType: 'project',
            targetSlug: $slug,
            ipAddress: $request->ip(),
        );

        return response()->json(['message' => 'Proyek berhasil dihapus.']);
    }

    public function syncNow(Request $request, GithubSyncService $syncService): JsonResponse
    {
        $validated = $request->validate([
            'repo' => ['nullable', 'string', 'max:255'],
        ]);

        $specificRepo = $validated['repo'] ?? null;
        $repos = is_string($specificRepo) && $specificRepo !== ''
            ? [$specificRepo]
            : $syncService->fetchPortfolioRepositoriesForOwner();

        foreach ($repos as $repoFullName) {
            SyncGithubRepositoryJob::dispatch(
                repoFullName: $repoFullName,
                triggerSource: SyncTriggerSource::Manual,
                eventType: 'admin.manual_sync',
                requirePortfolioTopic: $specificRepo === null || $specificRepo === '',
            );
        }

        return response()->json([
            'message' => 'Sinkronisasi GitHub dimasukkan ke antrean.',
            'queued_repositories' => $repos,
        ], 202);
    }

    public function syncLogs(): JsonResponse
    {
        $logs = GithubSyncLog::query()
            ->latest('id')
            ->paginate(30);

        return response()->json($logs);
    }
}
