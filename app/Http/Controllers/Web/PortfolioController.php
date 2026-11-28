<?php

namespace App\Http\Controllers\Web;

use App\Enums\ProjectCategory;
use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PortfolioController extends Controller
{
    public function index(Request $request): Response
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

        $projects = $query
            ->orderBy('sort_order')
            ->orderByDesc('is_featured')
            ->orderByDesc('last_synced_at')
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString();

        $availableStacks = Project::query()
            ->visible()
            ->whereNotNull('stacks')
            ->pluck('stacks')
            ->flatten()
            ->filter(static fn (mixed $stack): bool => is_string($stack) && trim($stack) !== '')
            ->unique()
            ->sort()
            ->values()
            ->all();

        return Inertia::render('portfolio/index', [
            'projects' => [
                'data' => ProjectResource::collection($projects->getCollection())->resolve($request),
                'current_page' => $projects->currentPage(),
                'last_page' => $projects->lastPage(),
                'total' => $projects->total(),
            ],
            'filters' => [
                'category' => $category,
                'stack' => $stackFilter,
                'search' => $search,
                'featured' => $request->boolean('featured'),
            ],
            'categories' => array_map(
                static fn (ProjectCategory $item): array => [
                    'value' => $item->value,
                    'label' => $item->label(),
                ],
                ProjectCategory::cases(),
            ),
            'availableStacks' => $availableStacks,
        ]);
    }

    public function show(Request $request, string $slug): Response
    {
        $project = Project::query()
            ->visible()
            ->where('slug', $slug)
            ->firstOrFail();

        $relatedProjects = Project::query()
            ->visible()
            ->where('id', '!=', $project->id)
            ->where('category', $project->category)
            ->orderByDesc('is_featured')
            ->orderByDesc('id')
            ->limit(3)
            ->get();

        return Inertia::render('portfolio/show', [
            'project' => ProjectResource::make($project)->resolve($request),
            'relatedProjects' => ProjectResource::collection($relatedProjects)->resolve($request),
        ]);
    }
}
