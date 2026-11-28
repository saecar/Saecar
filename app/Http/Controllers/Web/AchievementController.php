<?php

namespace App\Http\Controllers\Web;

use App\Enums\AchievementCategory;
use App\Enums\AchievementType;
use App\Http\Controllers\Controller;
use App\Http\Resources\AchievementResource;
use App\Models\Achievement;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AchievementController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Achievement::query()->published();

        $category = $request->string('category')->toString();
        if ($category !== '' && AchievementCategory::tryFrom($category) !== null) {
            $query->where('category', $category);
        }

        $type = $request->string('type')->toString();
        if ($type !== '' && AchievementType::tryFrom($type) !== null) {
            $query->where('type', $type);
        }

        $search = $request->string('search')->trim()->toString();
        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], Str::lower($search));
            $needle = "%{$escaped}%";
            $query->where(function (Builder $builder) use ($needle): void {
                $builder->whereRaw('LOWER(title) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(issuer) LIKE ?', [$needle]);
            });
        }

        $achievements = $query
            ->orderBy('sort_order')
            ->orderByDesc('issued_at')
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('achievements/index', [
            'achievements' => [
                'data' => AchievementResource::collection($achievements->getCollection())->resolve($request),
                'current_page' => $achievements->currentPage(),
                'last_page' => $achievements->lastPage(),
                'total' => $achievements->total(),
            ],
            'filters' => [
                'category' => $category,
                'type' => $type,
                'search' => $search,
            ],
            'categories' => array_map(
                static fn (AchievementCategory $item): array => [
                    'value' => $item->value,
                    'label' => $item->label(),
                ],
                AchievementCategory::cases(),
            ),
            'types' => array_map(
                static fn (AchievementType $item): array => [
                    'value' => $item->value,
                    'label' => $item->label(),
                ],
                AchievementType::cases(),
            ),
        ]);
    }
}
