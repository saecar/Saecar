<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\AchievementResource;
use App\Http\Resources\ProjectResource;
use App\Http\Resources\ServicePackageResource;
use App\Models\Achievement;
use App\Models\Project;
use App\Models\ServicePackage;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request): Response
    {
        $featuredProjects = Project::query()
            ->visible()
            ->orderByDesc('is_featured')
            ->orderBy('sort_order')
            ->orderByDesc('last_synced_at')
            ->orderByDesc('id')
            ->limit(6)
            ->get();

        $featuredAchievements = Achievement::query()
            ->published()
            ->orderByDesc('is_featured')
            ->orderBy('sort_order')
            ->orderByDesc('issued_at')
            ->limit(4)
            ->get();

        $packages = ServicePackage::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('base_price')
            ->limit(3)
            ->get();

        return Inertia::render('home', [
            'featuredProjects' => ProjectResource::collection($featuredProjects)->resolve($request),
            'featuredAchievements' => AchievementResource::collection($featuredAchievements)->resolve($request),
            'packages' => ServicePackageResource::collection($packages)->resolve($request),
            'stats' => [
                'projectsCount' => Project::query()->visible()->count(),
                'achievementsCount' => Achievement::query()->published()->count(),
                'packagesCount' => ServicePackage::query()->active()->count(),
            ],
        ]);
    }
}
