<?php

namespace Database\Factories;

use App\Enums\AddonCategory;
use App\Enums\AddonPricingMode;
use App\Models\ServiceAddon;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ServiceAddon>
 */
class ServiceAddonFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = rtrim(fake()->unique()->sentence(3), '.');

        return [
            'name' => Str::title($name),
            'slug' => Str::slug($name),
            'category' => AddonCategory::Feature,
            'description' => fake()->sentence(),
            'pricing_mode' => AddonPricingMode::Fixed,
            'price_value' => 500000,
            'extra_days' => 2,
            'is_active' => true,
            'sort_order' => 0,
        ];
    }

    public function percentage(int $percent = 25): static
    {
        return $this->state(fn (array $attributes): array => [
            'pricing_mode' => AddonPricingMode::Percentage,
            'price_value' => $percent,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_active' => false,
        ]);
    }
}
