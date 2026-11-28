<?php

namespace App\Http\Resources;

use App\Models\Project;
use App\Services\MarkdownService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * @mixin Project
 */
class ProjectResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $imageUrl = null;
        if (is_string($this->image_path) && $this->image_path !== '') {
            $imageUrl = str_starts_with($this->image_path, 'http')
                ? $this->image_path
                : Storage::disk('public')->url($this->image_path);
        }

        return [
            'id' => $this->id,
            'title' => $this->formatDisplayText($this->title),
            'slug' => $this->slug,
            'description' => $this->description !== null ? $this->formatDisplayText($this->description) : null,
            'content' => $this->content,
            'content_html' => app(MarkdownService::class)->toSafeHtml(
                $this->content !== null ? $this->formatDisplayText($this->content) : null,
            ),
            'thumbnail' => $this->thumbnail,
            'thumbnail_url' => $this->thumbnail_url,
            'image_path' => $this->image_path,
            'image_url' => $this->thumbnail_url,
            'link_demo' => $this->link_demo,
            'link_github' => $this->link_github,
            'stacks' => $this->stacks ?? [],
            'category' => $this->category->value,
            'category_label' => $this->category->label(),
            'is_show' => $this->is_show,
            'is_featured' => $this->is_featured,
            'auto_generated' => $this->auto_generated,
            'is_custom_locked' => $this->is_custom_locked,
            'source_repo' => $this->source_repo,
            'stars_count' => $this->stars_count,
            'sort_order' => $this->sort_order,
            'last_synced_at' => $this->last_synced_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }

    private function formatDisplayText(string $text): string
    {
        return preg_replace('/\bportfolioo\b/i', 'Portfolio', $text) ?? $text;
    }
}
