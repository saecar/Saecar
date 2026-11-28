<?php

namespace Database\Factories;

use App\Enums\AchievementCategory;
use App\Enums\AchievementType;
use App\Models\Achievement;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Achievement>
 */
class AchievementFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = rtrim(fake()->unique()->sentence(4), '.');

        return [
            'title' => Str::title($title),
            'slug' => Str::slug($title),
            'category' => AchievementCategory::Tech,
            'type' => AchievementType::Certificate,
            'issuer' => fake()->company(),
            'credential_id' => strtoupper(Str::random(10)),
            'credential_url' => fake()->url(),
            'issued_at' => fake()->date(),
            'expires_at' => null,
            'image_path' => null,
            'file_path' => null,
            'skills' => ['Laravel', 'PostgreSQL'],
            'description' => fake()->sentence(),
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 0,
        ];
    }

    public function draft(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_published' => false,
        ]);
    }
}
