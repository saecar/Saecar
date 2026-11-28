<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\AchievementCategory;
use App\Enums\AchievementType;
use App\Http\Controllers\Controller;
use App\Http\Resources\AchievementResource;
use App\Models\Achievement;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class AchievementController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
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

        if ($request->boolean('featured')) {
            $query->featured();
        }

        $search = $request->string('search')->trim()->toString();
        if ($search !== '') {
            $needle = '%'.Str::lower($search).'%';
            $query->where(function (Builder $builder) use ($needle): void {
                $builder->whereRaw('LOWER(title) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(issuer) LIKE ?', [$needle]);
            });
        }

        $perPage = min(max($request->integer('per_page', 12), 1), 50);

        $achievements = $query
            ->orderBy('sort_order')
            ->orderByDesc('issued_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return AchievementResource::collection($achievements);
    }

    public function filters(): JsonResponse
    {
        return response()->json([
            'categories' => array_map(
                static fn (AchievementCategory $c): array => ['value' => $c->value, 'label' => $c->label()],
                AchievementCategory::cases(),
            ),
            'types' => array_map(
                static fn (AchievementType $t): array => ['value' => $t->value, 'label' => $t->label()],
                AchievementType::cases(),
            ),
        ]);
    }

    public function show(string $slug): AchievementResource
    {
        $achievement = Achievement::query()
            ->published()
            ->where('slug', $slug)
            ->firstOrFail();

        return AchievementResource::make($achievement);
    }
}
