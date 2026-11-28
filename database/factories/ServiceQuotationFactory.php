<?php

namespace Database\Factories;

use App\Enums\QuotationStatus;
use App\Models\ServicePackage;
use App\Models\ServiceQuotation;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ServiceQuotation>
 */
class ServiceQuotationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => 'QT-2026-'.strtoupper(Str::random(6)),
            'user_id' => User::factory(),
            'service_package_id' => ServicePackage::factory(),
            'chat_room_id' => null,
            'package_snapshot' => [
                'name' => 'Company Profile',
                'base_price' => 2500000,
            ],
            'addons_snapshot' => [],
            'base_price' => 2500000,
            'addons_total' => 0,
            'discount_amount' => 0,
            'total_price' => 2500000,
            'estimated_days_min' => 5,
            'estimated_days_max' => 10,
            'client_notes' => null,
            'status' => QuotationStatus::Draft,
        ];
    }
}
