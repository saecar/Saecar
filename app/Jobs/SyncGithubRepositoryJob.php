<?php

namespace App\Jobs;

use App\Enums\SyncTriggerSource;
use App\Services\GithubSyncService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SyncGithubRepositoryJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @var array<int, int>
     */
    public array $backoff = [10, 30, 60];

    public function __construct(
        public readonly string $repoFullName,
        public readonly SyncTriggerSource $triggerSource = SyncTriggerSource::Webhook,
        public readonly ?string $deliveryId = null,
        public readonly ?string $eventType = null,
        public readonly bool $requirePortfolioTopic = true,
    ) {}

    public function handle(GithubSyncService $syncService): void
    {
        $syncService->syncRepositoryFromGithub(
            repoFullName: $this->repoFullName,
            triggerSource: $this->triggerSource,
            deliveryId: $this->deliveryId,
            eventType: $this->eventType,
            requirePortfolioTopic: $this->requirePortfolioTopic,
        );
    }
}
