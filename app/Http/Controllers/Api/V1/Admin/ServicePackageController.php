<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreServicePackageRequest;
use App\Http\Requests\Admin\UpdateServicePackageRequest;
use App\Http\Resources\ServicePackageResource;
use App\Models\ServicePackage;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class ServicePackageController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $packages = ServicePackage::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ServicePackageResource::collection($packages);
    }

    public function store(StoreServicePackageRequest $request, AuditLogService $auditLogService): JsonResponse
    {
        $validated = $request->validated();
        $slug = Str::slug((string) ($validated['slug'] ?? $validated['name']));
        if ($slug === '' || ServicePackage::query()->where('slug', $slug)->exists()) {
            $slug = ($slug !== '' ? $slug : 'paket').'-'.Str::lower(Str::random(4));
        }

        $package = ServicePackage::query()->create([
            ...$validated,
            'slug' => $slug,
        ]);

        $auditLogService->record(
            action: 'admin.service_package_created',
            user: $request->user(),
            targetType: 'service_package',
            targetSlug: $package->slug,
            ipAddress: $request->ip(),
            metadata: ['base_price' => $package->base_price],
        );

        return response()->json([
            'data' => ServicePackageResource::make($package),
        ], 201);
    }

    public function update(
        UpdateServicePackageRequest $request,
        ServicePackage $servicePackage,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $servicePackage->update($request->validated());

        $auditLogService->record(
            action: 'admin.service_package_updated',
            user: $request->user(),
            targetType: 'service_package',
            targetSlug: $servicePackage->slug,
            ipAddress: $request->ip(),
            metadata: ['base_price' => $servicePackage->base_price],
        );

        return response()->json([
            'data' => ServicePackageResource::make($servicePackage->fresh()),
        ]);
    }

    public function destroy(
        Request $request,
        ServicePackage $servicePackage,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $slug = $servicePackage->slug;
        $servicePackage->delete();

        $auditLogService->record(
            action: 'admin.service_package_deleted',
            user: $request->user(),
            targetType: 'service_package',
            targetSlug: $slug,
            ipAddress: $request->ip(),
        );

        return response()->json(['message' => 'Paket layanan berhasil dihapus.']);
    }
}
