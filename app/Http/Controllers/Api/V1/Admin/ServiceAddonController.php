<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreServiceAddonRequest;
use App\Http\Requests\Admin\UpdateServiceAddonRequest;
use App\Http\Resources\ServiceAddonResource;
use App\Models\ServiceAddon;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class ServiceAddonController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $addons = ServiceAddon::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ServiceAddonResource::collection($addons);
    }

    public function store(StoreServiceAddonRequest $request, AuditLogService $auditLogService): JsonResponse
    {
        $validated = $request->validated();
        $slug = Str::slug((string) ($validated['slug'] ?? $validated['name']));
        if ($slug === '' || ServiceAddon::query()->where('slug', $slug)->exists()) {
            $slug = ($slug !== '' ? $slug : 'addon').'-'.Str::lower(Str::random(4));
        }

        $addon = ServiceAddon::query()->create([
            ...$validated,
            'slug' => $slug,
        ]);

        $auditLogService->record(
            action: 'admin.service_addon_created',
            user: $request->user(),
            targetType: 'service_addon',
            targetSlug: $addon->slug,
            ipAddress: $request->ip(),
            metadata: ['price_value' => $addon->price_value],
        );

        return response()->json([
            'data' => ServiceAddonResource::make($addon),
        ], 201);
    }

    public function update(
        UpdateServiceAddonRequest $request,
        ServiceAddon $serviceAddon,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $serviceAddon->update($request->validated());

        $auditLogService->record(
            action: 'admin.service_addon_updated',
            user: $request->user(),
            targetType: 'service_addon',
            targetSlug: $serviceAddon->slug,
            ipAddress: $request->ip(),
            metadata: ['price_value' => $serviceAddon->price_value],
        );

        return response()->json([
            'data' => ServiceAddonResource::make($serviceAddon->fresh()),
        ]);
    }

    public function destroy(
        Request $request,
        ServiceAddon $serviceAddon,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $slug = $serviceAddon->slug;
        $serviceAddon->delete();

        $auditLogService->record(
            action: 'admin.service_addon_deleted',
            user: $request->user(),
            targetType: 'service_addon',
            targetSlug: $slug,
            ipAddress: $request->ip(),
        );

        return response()->json(['message' => 'Add-on layanan berhasil dihapus.']);
    }
}
