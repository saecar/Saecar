<?php

namespace App\Console\Commands;

use App\Enums\SyncTriggerSource;
use App\Jobs\SyncGithubRepositoryJob;
use App\Services\GithubSyncService;
use Illuminate\Console\Command;

class SyncGithubRepositoriesCommand extends Command
{
    protected $signature = 'portfolio:sync-github
        {--repo= : Sinkronkan satu repositori tertentu (format owner/repo)}
        {--sync : Jalankan sinkronisasi secara langsung tanpa queue}';

    protected $description = 'Sinkronkan repositori GitHub bertopic portfolio ke database portofolio';

    public function handle(GithubSyncService $syncService): int
    {
        $specificRepo = $this->option('repo');
        $runSync = (bool) $this->option('sync');

        $repos = is_string($specificRepo) && $specificRepo !== ''
            ? [$specificRepo]
            : $syncService->fetchPortfolioRepositoriesForOwner();

        if ($repos === []) {
            $this->info('Tidak ada repositori dengan topic "portfolio" yang ditemukan.');

            return self::SUCCESS;
        }

        foreach ($repos as $repoFullName) {
            if ($runSync) {
                $syncService->syncRepositoryFromGithub(
                    repoFullName: $repoFullName,
                    triggerSource: SyncTriggerSource::Cron,
                    eventType: 'cli.sync',
                    requirePortfolioTopic: $specificRepo === null || $specificRepo === '',
                );
                $this->line("Tersinkron: {$repoFullName}");
            } else {
                SyncGithubRepositoryJob::dispatch(
                    repoFullName: $repoFullName,
                    triggerSource: SyncTriggerSource::Cron,
                    eventType: 'cli.sync',
                    requirePortfolioTopic: $specificRepo === null || $specificRepo === '',
                );
                $this->line("Masuk antrean: {$repoFullName}");
            }
        }

        $this->info('Proses sinkronisasi GitHub selesai.');

        return self::SUCCESS;
    }
}
