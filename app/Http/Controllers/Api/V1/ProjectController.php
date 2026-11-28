<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ProjectCategory;
use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Project::query()->visible();

        $category = $request->string('category')->toString();
        if ($category !== '' && ProjectCategory::tryFrom($category) !== null) {
            $query->where('category', $category);
        }

        if ($request->boolean('featured')) {
            $query->featured();
        }

        $search = $request->string('search')->trim()->toString();
        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], Str::lower($search));
            $needle = "%{$escaped}%";
            $query->where(function (Builder $builder) use ($needle): void {
                $builder->whereRaw('LOWER(title) LIKE ?', [$needle])
                    ->orWhereRaw("LOWER(COALESCE(description, '')) LIKE ?", [$needle]);
            });
        }

        $stackFilter = $request->string('stack')->trim()->toString();
        if ($stackFilter !== '') {
            $escapedStack = str_replace(['\\', '%', '_', '"'], ['\\\\', '\\%', '\\_', ''], Str::lower($stackFilter));
            $query->whereRaw('LOWER(CAST(stacks AS TEXT)) LIKE ?', ["%\"{$escapedStack}\"%"]);
        }

        $perPage = min(max($request->integer('per_page', 12), 1), 50);

        $projects = $query
            ->orderBy('sort_order')
            ->orderByDesc('is_featured')
            ->orderByDesc('last_synced_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ProjectResource::collection($projects);
    }

    public function show(string $slug): ProjectResource
    {
        $project = Project::query()
            ->visible()
            ->where('slug', $slug)
            ->firstOrFail();

        return ProjectResource::make($project);
    }
}
