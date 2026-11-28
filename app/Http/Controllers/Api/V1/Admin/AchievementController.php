<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAchievementRequest;
use App\Http\Requests\Admin\UpdateAchievementRequest;
use App\Http\Resources\AchievementResource;
use App\Models\Achievement;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AchievementController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        $achievements = Achievement::query()
            ->orderBy('sort_order')
            ->orderByDesc('issued_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return AchievementResource::collection($achievements);
    }

    public function store(StoreAchievementRequest $request, AuditLogService $auditLogService): JsonResponse
    {
        $validated = $request->validated();
        $slug = Str::slug((string) ($validated['slug'] ?? $validated['title']));
        if ($slug === '' || Achievement::query()->where('slug', $slug)->exists()) {
            $slug = ($slug !== '' ? $slug : 'achievement').'-'.Str::lower(Str::random(4));
        }

        $imagePath = null;
        if ($request->hasFile('image')) {
            /** @var UploadedFile $image */
            $image = $request->file('image');
            $stored = $image->store('achievements/images', 'public');
            if ($stored !== false) {
                $imagePath = $stored;
            }
        }

        $filePath = null;
        if ($request->hasFile('file')) {
            /** @var UploadedFile $doc */
            $doc = $request->file('file');
            $stored = $doc->store('achievements/files', 'public');
            if ($stored !== false) {
                $filePath = $stored;
            }
        }

        $achievement = Achievement::query()->create([
            ...$validated,
            'slug' => $slug,
            'image_path' => $imagePath,
            'file_path' => $filePath,
        ]);

        $auditLogService->record(
            action: 'admin.achievement_created',
            user: $request->user(),
            targetType: 'achievement',
            targetSlug: $achievement->slug,
            ipAddress: $request->ip(),
        );

        return response()->json([
            'data' => AchievementResource::make($achievement),
        ], 201);
    }

    public function update(
        UpdateAchievementRequest $request,
        Achievement $achievement,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $validated = $request->validated();

        if ($request->hasFile('image')) {
            /** @var UploadedFile $image */
            $image = $request->file('image');
            $stored = $image->store('achievements/images', 'public');
            if ($stored !== false) {
                if (is_string($achievement->image_path)) {
                    Storage::disk('public')->delete($achievement->image_path);
                }
                $validated['image_path'] = $stored;
            }
        }

        if ($request->hasFile('file')) {
            /** @var UploadedFile $doc */
            $doc = $request->file('file');
            $stored = $doc->store('achievements/files', 'public');
            if ($stored !== false) {
                if (is_string($achievement->file_path)) {
                    Storage::disk('public')->delete($achievement->file_path);
                }
                $validated['file_path'] = $stored;
            }
        }

        $achievement->update($validated);

        $auditLogService->record(
            action: 'admin.achievement_updated',
            user: $request->user(),
            targetType: 'achievement',
            targetSlug: $achievement->slug,
            ipAddress: $request->ip(),
        );

        return response()->json([
            'data' => AchievementResource::make($achievement->fresh()),
        ]);
    }

    public function destroy(
        Request $request,
        Achievement $achievement,
        AuditLogService $auditLogService,
    ): JsonResponse {
        $slug = $achievement->slug;

        if (is_string($achievement->image_path)) {
            Storage::disk('public')->delete($achievement->image_path);
        }
        if (is_string($achievement->file_path)) {
            Storage::disk('public')->delete($achievement->file_path);
        }

        $achievement->delete();

        $auditLogService->record(
            action: 'admin.achievement_deleted',
            user: $request->user(),
            targetType: 'achievement',
            targetSlug: $slug,
            ipAddress: $request->ip(),
        );

        return response()->json(['message' => 'Achievement berhasil dihapus.']);
    }
}
