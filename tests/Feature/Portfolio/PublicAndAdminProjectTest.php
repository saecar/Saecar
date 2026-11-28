<?php

use App\Enums\ProjectCategory;
use App\Models\Project;
use App\Models\User;

test('public project listing hides hidden projects and filters by category and stack', function () {
    Project::factory()->create([
        'title' => 'Laravel Billing App',
        'slug' => 'laravel-billing-app',
        'category' => ProjectCategory::WebFullstack,
        'stacks' => ['Laravel', 'PostgreSQL'],
        'is_show' => true,
    ]);

    Project::factory()->create([
        'title' => 'IoT Weather Sensor',
        'slug' => 'iot-weather-sensor',
        'category' => ProjectCategory::Iot,
        'stacks' => ['ESP32', 'MQTT'],
        'is_show' => true,
    ]);

    Project::factory()->hidden()->create([
        'title' => 'Secret Client Repo',
        'slug' => 'secret-client-repo',
    ]);

    $response = $this->getJson('/api/v1/projects?category=web-fullstack&stack=laravel');

    $response->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.slug', 'laravel-billing-app');

    $this->getJson('/api/v1/projects/secret-client-repo')->assertNotFound();
});

test('public project detail strips unsafe html tags from markdown content', function () {
    Project::factory()->create([
        'slug' => 'xss-check-project',
        'content' => "# Aman\n\n<script>alert('xss')</script>\n\n[Klik](javascript:alert(1))",
        'is_show' => true,
    ]);

    $response = $this->getJson('/api/v1/projects/xss-check-project');

    $response->assertOk();
    $html = (string) $response->json('data.content_html');

    expect($html)
        ->toContain('<h1>Aman</h1>')
        ->not->toContain('<script>')
        ->not->toContain('javascript:');
});

test('non owner cannot access admin project endpoints while owner can manage projects', function () {
    $client = User::factory()->create();
    $owner = User::factory()->owner()->create();

    $this->actingAs($client)
        ->postJson('/api/v1/admin/projects', [
            'title' => 'Unauthorized',
            'category' => 'web',
        ])
        ->assertForbidden();

    $createResponse = $this->actingAs($owner)
        ->postJson('/api/v1/admin/projects', [
            'title' => 'Portfolio Laravel',
            'category' => 'web-fullstack',
            'stacks' => ['Laravel', 'React'],
            'description' => 'Dibuat oleh owner.',
        ]);

    $createResponse->assertCreated()
        ->assertJsonPath('data.is_custom_locked', true);

    $projectId = $createResponse->json('data.id');

    $this->actingAs($owner)
        ->patchJson("/api/v1/admin/projects/{$projectId}", [
            'title' => 'Portfolio Laravel Updated',
            'is_featured' => true,
        ])
        ->assertOk()
        ->assertJsonPath('data.title', 'Portfolio Laravel Updated')
        ->assertJsonPath('data.is_featured', true);

    $this->actingAs($owner)
        ->deleteJson("/api/v1/admin/projects/{$projectId}")
        ->assertOk();

    $this->assertDatabaseMissing('projects', ['id' => $projectId]);
});
