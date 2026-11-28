<?php

namespace App\Models;

use App\Enums\ProjectCategory;
use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string|null $description
 * @property string|null $content
 * @property string|null $thumbnail
 * @property string|null $image_path
 * @property string|null $link_demo
 * @property string|null $link_github
 * @property array<int, string>|null $stacks
 * @property ProjectCategory $category
 * @property bool $is_show
 * @property bool $is_featured
 * @property bool $auto_generated
 * @property bool $is_custom_locked
 * @property string|null $source_repo
 * @property int|null $github_repo_id
 * @property int $stars_count
 * @property int $sort_order
 * @property Carbon|null $last_synced_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string|null $thumbnail_url
 */
#[Fillable([
    'title',
    'slug',
    'description',
    'content',
    'thumbnail',
    'image_path',
    'link_demo',
    'link_github',
    'stacks',
    'category',
    'is_show',
    'is_featured',
    'auto_generated',
    'is_custom_locked',
    'source_repo',
    'github_repo_id',
    'stars_count',
    'sort_order',
    'last_synced_at',
])]
class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'category' => ProjectCategory::Web->value,
        'is_show' => true,
        'is_featured' => false,
        'auto_generated' => false,
        'is_custom_locked' => false,
        'stars_count' => 0,
        'sort_order' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'stacks' => 'array',
            'category' => ProjectCategory::class,
            'is_show' => 'boolean',
            'is_featured' => 'boolean',
            'auto_generated' => 'boolean',
            'is_custom_locked' => 'boolean',
            'github_repo_id' => 'integer',
            'stars_count' => 'integer',
            'sort_order' => 'integer',
            'last_synced_at' => 'datetime',
        ];
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function visible(Builder $query): void
    {
        $query->where('is_show', true);
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function featured(Builder $query): void
    {
        $query->where('is_featured', true);
    }

    /**
     * @return HasMany<GithubSyncLog, $this>
     */
    public function syncLogs(): HasMany
    {
        return $this->hasMany(GithubSyncLog::class);
    }

    /**
     * Fallback berantai thumbnail URL:
     * 1. Manual thumbnail (URL penuh atau path di public/images/projects/)
     * 2. image_path lokal di storage
     * 3. Social preview GitHub (https://opengraph.githubassets.com/1/{owner}/{repo})
     *
     * @return Attribute<?string, never>
     */
    protected function thumbnailUrl(): Attribute
    {
        return Attribute::make(
            get: function (): ?string {
                if (is_string($this->thumbnail) && $this->thumbnail !== '') {
                    if (str_starts_with($this->thumbnail, 'http://') || str_starts_with($this->thumbnail, 'https://') || str_starts_with($this->thumbnail, '/')) {
                        return $this->thumbnail;
                    }

                    return '/images/projects/'.ltrim($this->thumbnail, '/');
                }

                if (is_string($this->image_path) && $this->image_path !== '') {
                    if (str_starts_with($this->image_path, 'http://') || str_starts_with($this->image_path, 'https://') || str_starts_with($this->image_path, '/')) {
                        return $this->image_path;
                    }

                    return Storage::disk('public')->url($this->image_path);
                }

                if (is_string($this->link_github) && $this->link_github !== '') {
                    if (preg_match('#github\.com/([^/]+)/([^/]+)#', $this->link_github, $matches)) {
                        $owner = trim($matches[1]);
                        $repo = trim($matches[2]);

                        return "https://opengraph.githubassets.com/1/{$owner}/{$repo}";
                    }
                }

                if (is_string($this->source_repo) && str_contains($this->source_repo, '/')) {
                    return "https://opengraph.githubassets.com/1/{$this->source_repo}";
                }

                return null;
            }
        );
    }
}
