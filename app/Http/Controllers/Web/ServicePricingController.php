<?php

namespace App\Http\Controllers\Web;

use App\Enums\AddonCategory;
use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceAddonResource;
use App\Http\Resources\ServicePackageResource;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ServicePricingController extends Controller
{
    public function index(Request $request): Response
    {
        $packages = ServicePackage::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('base_price')
            ->get();

        $addons = ServiceAddon::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return Inertia::render('services/index', [
            'packages' => ServicePackageResource::collection($packages)->resolve($request),
            'addons' => ServiceAddonResource::collection($addons)->resolve($request),
            'addonCategories' => array_map(
                static fn (AddonCategory $cat): array => [
                    'value' => $cat->value,
                    'label' => $cat->label(),
                ],
                AddonCategory::cases(),
            ),
        ]);
    }
}
