<?php

use App\Enums\ProjectCategory;
use App\Enums\SyncStatus;
use App\Enums\SyncTriggerSource;
use App\Jobs\SyncGithubRepositoryJob;
use App\Models\Project;
use App\Services\GithubSyncService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

test('automation health endpoint requires valid bearer token', function () {
    config()->set('services.portfolio.automation_token', 'secret-automation-token');

    $this->getJson('/api/v1/automation/health')->assertUnauthorized();

    $this->withToken('wrong-token')
        ->getJson('/api/v1/automation/health')
        ->assertUnauthorized();

    $this->withToken('secret-automation-token')
        ->getJson('/api/v1/automation/health')
        ->assertOk()
        ->assertJsonPath('ok', true)
        ->assertJsonPath('checks.database.ok', true);
});

test('automation studio can upload project image and sync project payload', function () {
    config()->set('services.portfolio.automation_token', 'secret-automation-token');
    Storage::fake('public');

    $image = UploadedFile::fake()->image('preview.webp', 1200, 630);

    $uploadResponse = $this->withToken('secret-automation-token')
        ->post('/api/v1/automation/upload', [
            'image' => $image,
            'slug' => 'smart-rfid-gate',
        ]);

    $uploadResponse->assertCreated();
    $imagePath = $uploadResponse->json('image_path');

    expect($imagePath)->toStartWith('projects/smart-rfid-gate-');
    Storage::disk('public')->assertExists($imagePath);

    $syncResponse = $this->withToken('secret-automation-token')
        ->postJson('/api/v1/automation/projects', [
            'title' => 'Smart RFID Gate',
            'slug' => 'smart-rfid-gate',
            'description' => 'Sistem gerbang otomatis berbasis ESP32 dan RFID.',
            'content' => "# Smart RFID Gate\n\nDokumentasi perangkat IoT.",
            'image_path' => $imagePath,
            'link_github' => 'https://github.com/saecar/smart-rfid-gate',
            'stacks' => ['ESP32', 'C++', 'MQTT'],
            'category' => ProjectCategory::Iot->value,
            'source_repo' => 'saecar/smart-rfid-gate',
        ]);

    $syncResponse->assertOk()
        ->assertJsonPath('data.slug', 'smart-rfid-gate')
        ->assertJsonPath('data.category', 'iot')
        ->assertJsonPath('data.auto_generated', true);

    $this->assertDatabaseHas('github_sync_logs', [
        'trigger_source' => SyncTriggerSource::Studio->value,
        'status' => SyncStatus::Success->value,
        'repo_full_name' => 'saecar/smart-rfid-gate',
    ]);

    $this->assertDatabaseHas('audit_logs', [
        'action' => 'studio.project_synced',
        'target_slug' => 'smart-rfid-gate',
    ]);
});

test('automation studio respects custom lock unless force overwrite is set', function () {
    config()->set('services.portfolio.automation_token', 'secret-automation-token');

    Project::factory()->locked()->create([
        'slug' => 'locked-app',
        'title' => 'Judul Custom Owner',
        'description' => 'Deskripsi yang dikunci owner.',
    ]);

    $this->withToken('secret-automation-token')
        ->postJson('/api/v1/automation/projects', [
            'title' => 'Judul Baru Dari Studio',
            'slug' => 'locked-app',
            'description' => 'Deskripsi baru dari AI.',
        ])
        ->assertOk();

    $this->assertDatabaseHas('projects', [
        'slug' => 'locked-app',
        'title' => 'Judul Custom Owner',
        'description' => 'Deskripsi yang dikunci owner.',
    ]);

    $this->withToken('secret-automation-token')
        ->postJson('/api/v1/automation/projects', [
            'title' => 'Judul Override Paksa',
            'slug' => 'locked-app',
            'description' => 'Deskripsi override.',
            'force_overwrite' => true,
        ])
        ->assertOk();

    $this->assertDatabaseHas('projects', [
        'slug' => 'locked-app',
        'title' => 'Judul Override Paksa',
        'description' => 'Deskripsi override.',
    ]);
});

test('github webhook validates signature and dispatches sync job only for portfolio topic', function () {
    config()->set('services.github.webhook_secret', 'whsec_test_123');
    Queue::fake([SyncGithubRepositoryJob::class]);

    $payload = json_encode([
        'repository' => [
            'full_name' => 'saecar/laravel-pos',
            'name' => 'laravel-pos',
            'topics' => ['portfolio', 'laravel'],
        ],
    ], JSON_THROW_ON_ERROR);

    $this->postJson('/api/v1/webhooks/github', json_decode($payload, true))
        ->assertUnauthorized();

    $signature = 'sha256='.hash_hmac('sha256', $payload, 'whsec_test_123');

    $this->call(
        method: 'POST',
        uri: '/api/v1/webhooks/github',
        server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $signature,
            'HTTP_X_GITHUB_EVENT' => 'push',
            'HTTP_X_GITHUB_DELIVERY' => 'delivery-abc-1',
        ],
        content: $payload,
    )->assertStatus(202);

    Queue::assertPushed(SyncGithubRepositoryJob::class, function (SyncGithubRepositoryJob $job): bool {
        return $job->repoFullName === 'saecar/laravel-pos'
            && $job->deliveryId === 'delivery-abc-1';
    });
});

test('github webhook skips repositories without portfolio topic', function () {
    config()->set('services.github.webhook_secret', 'whsec_test_123');
    Queue::fake([SyncGithubRepositoryJob::class]);

    $payload = json_encode([
        'repository' => [
            'full_name' => 'saecar/scratch-notes',
            'name' => 'scratch-notes',
            'topics' => ['notes'],
        ],
    ], JSON_THROW_ON_ERROR);

    $signature = 'sha256='.hash_hmac('sha256', $payload, 'whsec_test_123');

    $this->call(
        method: 'POST',
        uri: '/api/v1/webhooks/github',
        server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $signature,
            'HTTP_X_GITHUB_EVENT' => 'push',
            'HTTP_X_GITHUB_DELIVERY' => 'delivery-skip-1',
        ],
        content: $payload,
    )->assertStatus(202);

    Queue::assertNotPushed(SyncGithubRepositoryJob::class);

    $this->assertDatabaseHas('github_sync_logs', [
        'delivery_id' => 'delivery-skip-1',
        'status' => SyncStatus::Skipped->value,
    ]);
});

test('github sync service fetches repository metadata, languages, and readme from github api', function () {
    Http::preventStrayRequests();

    Http::fake([
        'https://api.github.com/repos/saecar/invoice-api' => Http::response([
            'id' => 777123,
            'name' => 'invoice-api',
            'full_name' => 'saecar/invoice-api',
            'description' => 'REST API sistem invoice',
            'homepage' => 'https://invoice.saecar.id',
            'html_url' => 'https://github.com/saecar/invoice-api',
            'stargazers_count' => 14,
            'topics' => ['portfolio', 'web-backend'],
        ]),
        'https://api.github.com/repos/saecar/invoice-api/readme' => Http::response([
            'content' => base64_encode("# Invoice API\n\nEndpoint dokumentasi."),
        ]),
        'https://api.github.com/repos/saecar/invoice-api/contents/package.json' => Http::response([], 404),
        'https://api.github.com/repos/saecar/invoice-api/contents/.portfolio.json' => Http::response([
            'content' => base64_encode(json_encode([
                'title' => 'Invoice REST API',
                'stacks' => ['Laravel', 'PostgreSQL', 'Redis'],
            ], JSON_THROW_ON_ERROR)),
        ]),
        'https://api.github.com/repos/saecar/invoice-api/languages' => Http::response([
            'PHP' => 9500,
        ]),
    ]);

    $project = app(GithubSyncService::class)->syncRepositoryFromGithub(
        repoFullName: 'saecar/invoice-api',
        triggerSource: SyncTriggerSource::Webhook,
        deliveryId: 'delivery-sync-1',
    );

    expect($project)->not->toBeNull()
        ->and($project?->title)->toBe('Invoice REST API')
        ->and($project?->category)->toBe(ProjectCategory::WebBackend)
        ->and($project?->stars_count)->toBe(14)
        ->and($project?->stacks)->toBe(['Laravel', 'PostgreSQL', 'Redis']);
});
