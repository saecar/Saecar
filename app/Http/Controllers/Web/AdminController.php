<?php

namespace App\Http\Controllers\Web;

use App\Enums\AchievementCategory;
use App\Enums\AchievementType;
use App\Enums\AddonCategory;
use App\Enums\AddonPricingMode;
use App\Enums\ProjectCategory;
use App\Enums\QuotationStatus;
use App\Enums\ServicePriceType;
use App\Http\Controllers\Controller;
use App\Http\Resources\AchievementResource;
use App\Http\Resources\ProjectResource;
use App\Http\Resources\ServiceAddonResource;
use App\Http\Resources\ServicePackageResource;
use App\Http\Resources\ServiceQuotationResource;
use App\Models\Achievement;
use App\Models\GithubSyncLog;
use App\Models\Project;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use App\Models\ServiceQuotation;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    public function index(Request $request): Response
    {
        $projects = Project::query()
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        $syncLogs = GithubSyncLog::query()
            ->latest('id')
            ->limit(25)
            ->get();

        $achievements = Achievement::query()
            ->orderBy('sort_order')
            ->orderByDesc('issued_at')
            ->limit(50)
            ->get();

        $packages = ServicePackage::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $addons = ServiceAddon::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $quotations = ServiceQuotation::query()
            ->with(['user', 'chatRoom'])
            ->latest('id')
            ->limit(30)
            ->get()
            ->map(static function (ServiceQuotation $quotation) use ($request): array {
                return [
                    ...ServiceQuotationResource::make($quotation)->resolve($request),
                    'client_name' => $quotation->user?->name,
                    'client_email' => $quotation->user?->email,
                ];
            })
            ->all();

        return Inertia::render('admin/dashboard', [
            'projects' => ProjectResource::collection($projects)->resolve($request),
            'syncLogs' => $syncLogs,
            'achievements' => AchievementResource::collection($achievements)->resolve($request),
            'packages' => ServicePackageResource::collection($packages)->resolve($request),
            'addons' => ServiceAddonResource::collection($addons)->resolve($request),
            'quotations' => $quotations,
            'options' => [
                'projectCategories' => array_map(
                    static fn (ProjectCategory $c): array => ['value' => $c->value, 'label' => $c->label()],
                    ProjectCategory::cases(),
                ),
                'achievementCategories' => array_map(
                    static fn (AchievementCategory $c): array => ['value' => $c->value, 'label' => $c->label()],
                    AchievementCategory::cases(),
                ),
                'achievementTypes' => array_map(
                    static fn (AchievementType $t): array => ['value' => $t->value, 'label' => $t->label()],
                    AchievementType::cases(),
                ),
                'priceTypes' => array_map(
                    static fn (ServicePriceType $p): array => ['value' => $p->value, 'label' => $p->label()],
                    ServicePriceType::cases(),
                ),
                'addonCategories' => array_map(
                    static fn (AddonCategory $c): array => ['value' => $c->value, 'label' => $c->label()],
                    AddonCategory::cases(),
                ),
                'addonPricingModes' => array_map(
                    static fn (AddonPricingMode $m): array => ['value' => $m->value, 'label' => $m === AddonPricingMode::Fixed ? 'Nominal Tetap (Rp)' : 'Persentase (%)'],
                    AddonPricingMode::cases(),
                ),
                'quotationStatuses' => array_map(
                    static fn (QuotationStatus $s): array => ['value' => $s->value, 'label' => $s->label()],
                    QuotationStatus::cases(),
                ),
            ],
        ]);
    }
}
