<?php

use App\Enums\AchievementCategory;
use App\Enums\AchievementType;
use App\Models\Achievement;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('public achievement listing excludes drafts and filters by category and type', function () {
    Achievement::factory()->create([
        'title' => 'AWS Certified Cloud Practitioner',
        'slug' => 'aws-cloud-practitioner',
        'category' => AchievementCategory::Tech,
        'type' => AchievementType::Certificate,
        'issuer' => 'Amazon Web Services',
        'is_published' => true,
    ]);

    Achievement::factory()->create([
        'title' => 'Juara 1 LKS Web Technologies',
        'slug' => 'juara-1-lks',
        'category' => AchievementCategory::Competition,
        'type' => AchievementType::Award,
        'issuer' => 'Kemendikbud',
        'is_published' => true,
    ]);

    Achievement::factory()->draft()->create([
        'title' => 'Draft Certificate',
        'slug' => 'draft-certificate',
    ]);

    $this->getJson('/api/v1/achievements?category=Competition&type=Award')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.slug', 'juara-1-lks');

    $this->getJson('/api/v1/achievements/draft-certificate')->assertNotFound();

    $this->getJson('/api/v1/achievements/filters')
        ->assertOk()
        ->assertJsonCount(4, 'categories')
        ->assertJsonCount(3, 'types');
});

test('owner can create update and delete achievement with image and pdf upload', function () {
    Storage::fake('public');
    $owner = User::factory()->owner()->create();
    $client = User::factory()->create();

    $this->actingAs($client)
        ->postJson('/api/v1/admin/achievements', [])
        ->assertForbidden();

    $response = $this->actingAs($owner)->post('/api/v1/admin/achievements', [
        'title' => 'Dicoding Laravel Expert',
        'category' => AchievementCategory::Education->value,
        'type' => AchievementType::Certificate->value,
        'issuer' => 'Dicoding Indonesia',
        'credential_id' => 'DCD-2026-01',
        'credential_url' => 'https://dicoding.com/certificates/DCD-2026-01',
        'image' => UploadedFile::fake()->image('cert.webp', 1000, 700),
        'file' => UploadedFile::fake()->create('cert.pdf', 200, 'application/pdf'),
        'skills' => ['Laravel', 'PostgreSQL'],
        'is_published' => true,
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.issuer', 'Dicoding Indonesia');

    $imagePath = $response->json('data.image_path');
    $filePath = $response->json('data.file_path');
    $id = $response->json('data.id');

    Storage::disk('public')->assertExists($imagePath);
    Storage::disk('public')->assertExists($filePath);

    $this->actingAs($owner)
        ->patchJson("/api/v1/admin/achievements/{$id}", [
            'title' => 'Dicoding Backend Expert',
            'is_featured' => true,
        ])
        ->assertOk()
        ->assertJsonPath('data.title', 'Dicoding Backend Expert')
        ->assertJsonPath('data.is_featured', true);

    $this->actingAs($owner)
        ->deleteJson("/api/v1/admin/achievements/{$id}")
        ->assertOk();

    Storage::disk('public')->assertMissing($imagePath);
    Storage::disk('public')->assertMissing($filePath);
});
