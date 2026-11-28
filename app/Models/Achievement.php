<?php

namespace App\Models;

use App\Enums\AchievementCategory;
use App\Enums\AchievementType;
use Database\Factories\AchievementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property AchievementCategory $category
 * @property AchievementType $type
 * @property string $issuer
 * @property string|null $credential_id
 * @property string|null $credential_url
 * @property Carbon|null $issued_at
 * @property Carbon|null $expires_at
 * @property string|null $image_path
 * @property string|null $file_path
 * @property array<int, string>|null $skills
 * @property string|null $description
 * @property bool $is_featured
 * @property bool $is_published
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'title',
    'slug',
    'category',
    'type',
    'issuer',
    'credential_id',
    'credential_url',
    'issued_at',
    'expires_at',
    'image_path',
    'file_path',
    'skills',
    'description',
    'is_featured',
    'is_published',
    'sort_order',
])]
class Achievement extends Model
{
    /** @use HasFactory<AchievementFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'category' => AchievementCategory::Tech->value,
        'type' => AchievementType::Certificate->value,
        'is_featured' => false,
        'is_published' => true,
        'sort_order' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => AchievementCategory::class,
            'type' => AchievementType::class,
            'issued_at' => 'date',
            'expires_at' => 'date',
            'skills' => 'array',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_published', true);
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function featured(Builder $query): void
    {
        $query->where('is_featured', true);
    }
}
