<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Automation\SyncStudioProjectRequest;
use App\Http\Requests\Automation\UploadAutomationMediaRequest;
use App\Http\Resources\ProjectResource;
use App\Models\GithubSyncLog;
use App\Services\GithubSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class AutomationController extends Controller
{
    public function health(): JsonResponse
    {
        $checks = [];

        try {
            DB::select('SELECT 1');
            $checks['database'] = [
                'ok' => true,
                'connection' => config('database.default'),
            ];
        } catch (Throwable $exception) {
            $checks['database'] = [
                'ok' => false,
                'detail' => $exception->getMessage(),
            ];
        }

        $checks['storage'] = [
            'ok' => Storage::disk('public')->exists('.') || is_writable(storage_path('app/public')),
        ];

        $checks['github_webhook_secret'] = [
            'ok' => is_string(config('services.github.webhook_secret')) && config('services.github.webhook_secret') !== '',
        ];

        $checks['automation_token'] = [
            'ok' => is_string(config('services.portfolio.automation_token')) && config('services.portfolio.automation_token') !== '',
        ];

        $latestSync = GithubSyncLog::query()->latest('id')->first();
        $checks['last_sync'] = [
            'ok' => true,
            'detail' => $latestSync !== null ? [
                'source' => $latestSync->trigger_source->value,
                'status' => $latestSync->status->value,
                'repo' => $latestSync->repo_full_name,
                'processed_at' => $latestSync->processed_at?->toIso8601String(),
            ] : 'Belum ada riwayat sinkronisasi.',
        ];

        $healthy = $checks['database']['ok'] && $checks['storage']['ok'];

        return response()->json([
            'ok' => $healthy,
            'checks' => $checks,
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 200 : 503);
    }

    public function upload(UploadAutomationMediaRequest $request): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('image');
        $slug = $request->string('slug')->toString();
        $baseName = $slug !== '' ? Str::slug($slug) : Str::uuid()->toString();
        $extension = $file->guessExtension() ?: $file->extension() ?: 'webp';
        $fileName = "{$baseName}-".now()->format('YmdHis').".{$extension}";

        $path = $file->storeAs('projects', $fileName, 'public');

        if ($path === false) {
            return response()->json(['message' => 'Gagal menyimpan gambar proyek.'], 500);
        }

        return response()->json([
            'image_path' => $path,
            'image_url' => Storage::disk('public')->url($path),
        ], 201);
    }

    public function syncProject(SyncStudioProjectRequest $request, GithubSyncService $syncService): JsonResponse
    {
        $project = $syncService->syncFromAutomationStudio(
            payload: $request->validated(),
            ipAddress: $request->ip(),
        );

        return response()->json([
            'message' => 'Proyek berhasil disinkronkan dari Portfolio Automation Studio.',
            'data' => ProjectResource::make($project),
        ]);
    }
}
