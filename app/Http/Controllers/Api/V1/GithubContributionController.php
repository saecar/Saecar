<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\GithubSyncService;
use Illuminate\Http\JsonResponse;

class GithubContributionController extends Controller
{
    public function __construct(public GithubSyncService $githubSyncService) {}

    public function __invoke(): JsonResponse
    {
        $configuredUsername = config('services.github.username', 'saecar');
        $username = is_string($configuredUsername) && trim($configuredUsername) !== ''
            ? trim($configuredUsername)
            : 'saecar';

        $days = $this->githubSyncService->fetchContributionCalendar($username);

        return response()->json([
            'data' => [
                'username' => $username,
                'is_live' => $days !== [],
                'days' => $days,
            ],
        ]);
    }
}
