<?php

namespace App\Models;

use App\Enums\ServicePriceType;
use Database\Factories\ServicePackageFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $slug
 * @property string|null $tagline
 * @property string|null $description
 * @property int $base_price
 * @property ServicePriceType $price_type
 * @property string $currency
 * @property int $estimated_days_min
 * @property int $estimated_days_max
 * @property array<int, string>|null $features
 * @property bool $is_popular
 * @property bool $is_active
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name',
    'slug',
    'tagline',
    'description',
    'base_price',
    'price_type',
    'currency',
    'estimated_days_min',
    'estimated_days_max',
    'features',
    'is_popular',
    'is_active',
    'sort_order',
])]
class ServicePackage extends Model
{
    /** @use HasFactory<ServicePackageFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'price_type' => ServicePriceType::Fixed->value,
        'currency' => 'IDR',
        'estimated_days_min' => 3,
        'estimated_days_max' => 7,
        'is_popular' => false,
        'is_active' => true,
        'sort_order' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'base_price' => 'integer',
            'price_type' => ServicePriceType::class,
            'estimated_days_min' => 'integer',
            'estimated_days_max' => 'integer',
            'features' => 'array',
            'is_popular' => 'boolean',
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

    /**
     * @return HasMany<ServiceQuotation, $this>
     */
    public function quotations(): HasMany
    {
        return $this->hasMany(ServiceQuotation::class);
    }
}
