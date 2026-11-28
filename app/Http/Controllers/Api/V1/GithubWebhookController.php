<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\SyncStatus;
use App\Enums\SyncTriggerSource;
use App\Http\Controllers\Controller;
use App\Jobs\SyncGithubRepositoryJob;
use App\Models\GithubSyncLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GithubWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $eventType = $request->header('X-GitHub-Event', 'push');
        $deliveryId = $request->header('X-GitHub-Delivery');

        if ($eventType === 'ping') {
            return response()->json(['message' => 'pong']);
        }

        if (is_string($deliveryId) && $deliveryId !== '' && GithubSyncLog::query()->where('delivery_id', $deliveryId)->exists()) {
            return response()->json(['message' => 'Delivery sudah diproses sebelumnya.']);
        }

        /** @var array<string, mixed>|null $payload */
        $payload = $request->json()->all();
        $repoFullName = $payload['repository']['full_name'] ?? null;

        if (! is_string($repoFullName) || $repoFullName === '') {
            return response()->json(['message' => 'Payload repositori GitHub tidak valid.'], 400);
        }

        $topics = $payload['repository']['topics'] ?? null;
        if (is_array($topics) && ! in_array('portfolio', $topics, true)) {
            GithubSyncLog::query()->create([
                'delivery_id' => is_string($deliveryId) && $deliveryId !== '' ? $deliveryId : null,
                'trigger_source' => SyncTriggerSource::Webhook,
                'event_type' => $eventType,
                'repo_full_name' => $repoFullName,
                'status' => SyncStatus::Skipped,
                'error_message' => "Repositori tidak memiliki topic 'portfolio'.",
                'processed_at' => now(),
            ]);

            return response()->json([
                'message' => 'Repositori dilewati karena tidak memiliki topic portfolio.',
            ], 202);
        }

        SyncGithubRepositoryJob::dispatch(
            repoFullName: $repoFullName,
            triggerSource: SyncTriggerSource::Webhook,
            deliveryId: is_string($deliveryId) && $deliveryId !== '' ? $deliveryId : null,
            eventType: $eventType,
            requirePortfolioTopic: true,
        );

        return response()->json([
            'message' => 'Webhook diterima dan dimasukkan ke antrean sinkronisasi.',
            'repository' => $repoFullName,
        ], 202);
    }
}
