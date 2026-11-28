<?php

namespace App\Models;

use App\Enums\AddonCategory;
use App\Enums\AddonPricingMode;
use Database\Factories\ServiceAddonFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $slug
 * @property AddonCategory $category
 * @property string|null $description
 * @property AddonPricingMode $pricing_mode
 * @property int $price_value
 * @property int $extra_days
 * @property bool $is_active
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name',
    'slug',
    'category',
    'description',
    'pricing_mode',
    'price_value',
    'extra_days',
    'is_active',
    'sort_order',
])]
class ServiceAddon extends Model
{
    /** @use HasFactory<ServiceAddonFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'category' => AddonCategory::Feature->value,
        'pricing_mode' => AddonPricingMode::Fixed->value,
        'extra_days' => 0,
        'is_active' => true,
        'sort_order' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => AddonCategory::class,
            'pricing_mode' => AddonPricingMode::class,
            'price_value' => 'integer',
            'extra_days' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('is_active', true);
    }
}
