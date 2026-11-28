<?php

namespace Database\Factories;

use App\Enums\ServicePriceType;
use App\Models\ServicePackage;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ServicePackage>
 */
class ServicePackageFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = rtrim(fake()->unique()->sentence(2), '.');

        return [
            'name' => Str::title($name),
            'slug' => Str::slug($name),
            'tagline' => fake()->sentence(6),
            'description' => fake()->paragraph(),
            'base_price' => 2500000,
            'price_type' => ServicePriceType::Fixed,
            'currency' => 'IDR',
            'estimated_days_min' => 5,
            'estimated_days_max' => 10,
            'features' => ['Desain Responsif', 'Integrasi Database', 'Deploy ke Server'],
            'is_popular' => false,
            'is_active' => true,
            'sort_order' => 0,
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_active' => false,
        ]);
    }
}
