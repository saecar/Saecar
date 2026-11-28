<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\AddonCategory;
use App\Enums\ServicePriceType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Pricing\EstimatePricingRequest;
use App\Http\Requests\Pricing\StoreQuotationRequest;
use App\Http\Resources\ServiceAddonResource;
use App\Http\Resources\ServicePackageResource;
use App\Http\Resources\ServiceQuotationResource;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use App\Models\ServiceQuotation;
use App\Services\PricingEstimatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ServicePricingController extends Controller
{
    public function index(): JsonResponse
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

        return response()->json([
            'packages' => ServicePackageResource::collection($packages),
            'addons' => ServiceAddonResource::collection($addons),
            'meta' => [
                'price_types' => array_map(
                    static fn (ServicePriceType $type): array => ['value' => $type->value, 'label' => $type->label()],
                    ServicePriceType::cases(),
                ),
                'addon_categories' => array_map(
                    static fn (AddonCategory $cat): array => ['value' => $cat->value, 'label' => $cat->label()],
                    AddonCategory::cases(),
                ),
            ],
        ]);
    }

    public function estimate(EstimatePricingRequest $request, PricingEstimatorService $estimator): JsonResponse
    {
        $package = ServicePackage::query()
            ->active()
            ->findOrFail($request->integer('package_id'));

        /** @var array<int, int> $addonIds */
        $addonIds = array_map('intval', $request->input('addon_ids', []));

        return response()->json([
            'data' => $estimator->estimate($package, $addonIds),
        ]);
    }

    public function savePendingQuotation(EstimatePricingRequest $request): JsonResponse
    {
        $request->session()->put('intended_quotation', [
            'package_id' => $request->integer('package_id'),
            'addon_ids' => array_map('intval', $request->input('addon_ids', [])),
            'client_notes' => $request->input('client_notes'),
        ]);

        return response()->json([
            'message' => 'Draft estimasi disimpan. Silakan login menggunakan Google atau GitHub.',
        ]);
    }

    public function storeQuotation(StoreQuotationRequest $request, PricingEstimatorService $estimator): JsonResponse
    {
        $user = $request->user();

        if ($user === null) {
            return response()->json(['message' => 'Silakan login via Google atau GitHub terlebih dahulu.'], 401);
        }

        $package = ServicePackage::query()
            ->active()
            ->findOrFail($request->integer('package_id'));

        /** @var array<int, int> $addonIds */
        $addonIds = array_map('intval', $request->input('addon_ids', []));
        $notes = $request->string('client_notes')->toString();

        $quotation = $estimator->createQuotationWithChat(
            client: $user,
            package: $package,
            addonIds: $addonIds,
            clientNotes: $notes !== '' ? $notes : null,
        );

        return response()->json([
            'message' => 'Estimasi penawaran berhasil dibuat dan dikirim ke ruang chat pribadi.',
            'data' => ServiceQuotationResource::make($quotation),
        ], 201);
    }

    public function quotations(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $query = ServiceQuotation::query()->with('chatRoom');

        if (! $user->isOwner()) {
            $query->where('user_id', $user->id);
        }

        $quotations = $query->latest('id')->paginate(15);

        return ServiceQuotationResource::collection($quotations);
    }
}
