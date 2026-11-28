<?php

namespace Database\Factories;

use App\Enums\ProjectCategory;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = rtrim(fake()->unique()->sentence(3), '.');
        $slug = Str::slug($title);

        return [
            'title' => Str::title($title),
            'slug' => $slug,
            'description' => fake()->sentence(12),
            'content' => "# {$title}\n\n".fake()->paragraph(),
            'image_path' => null,
            'link_demo' => "https://{$slug}.example.com",
            'link_github' => "https://github.com/saecar/{$slug}",
            'stacks' => ['Laravel', 'React', 'PostgreSQL'],
            'category' => ProjectCategory::WebFullstack,
            'is_show' => true,
            'is_featured' => false,
            'auto_generated' => false,
            'is_custom_locked' => false,
            'source_repo' => "saecar/{$slug}",
            'github_repo_id' => null,
            'stars_count' => fake()->numberBetween(0, 50),
            'sort_order' => 0,
            'last_synced_at' => now(),
        ];
    }

    public function featured(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_featured' => true,
        ]);
    }

    public function hidden(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_show' => false,
        ]);
    }

    public function locked(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_custom_locked' => true,
        ]);
    }
}
