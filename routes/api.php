<?php

use App\Http\Controllers\Api\V1\AchievementController;
use App\Http\Controllers\Api\V1\AutomationController;
use App\Http\Controllers\Api\V1\GithubContributionController;
use App\Http\Controllers\Api\V1\GithubWebhookController;
use App\Http\Controllers\Api\V1\ProjectController;
use App\Http\Controllers\Api\V1\ServicePricingController;
use App\Http\Middleware\VerifyAutomationToken;
use App\Http\Middleware\VerifyGithubWebhookSignature;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    // Public Portfolio
    Route::get('/projects', [ProjectController::class, 'index'])->name('api.projects.index');
    Route::get('/projects/{slug}', [ProjectController::class, 'show'])->name('api.projects.show');
    Route::get('/github/contributions', GithubContributionController::class)->name('api.github.contributions');

    // Public Achievements & Certificates
    Route::get('/achievements/filters', [AchievementController::class, 'filters'])->name('api.achievements.filters');
    Route::get('/achievements', [AchievementController::class, 'index'])->name('api.achievements.index');
    Route::get('/achievements/{slug}', [AchievementController::class, 'show'])->name('api.achievements.show');

    // Public Services & Pricing Calculator
    Route::get('/services', [ServicePricingController::class, 'index'])->name('api.services.index');
    Route::post('/pricing/estimate', [ServicePricingController::class, 'estimate'])
        ->middleware('throttle:pricing-estimate')
        ->name('api.pricing.estimate');

    // GitHub Webhook
    Route::post('/webhooks/github', GithubWebhookController::class)
        ->middleware(VerifyGithubWebhookSignature::class)
        ->name('api.webhooks.github');

    // Portfolio Automation Studio Bridge
    Route::prefix('automation')
        ->middleware(['throttle:automation', VerifyAutomationToken::class])
        ->group(function (): void {
            Route::get('/health', [AutomationController::class, 'health'])->name('api.automation.health');
            Route::post('/upload', [AutomationController::class, 'upload'])->name('api.automation.upload');
            Route::post('/projects', [AutomationController::class, 'syncProject'])->name('api.automation.projects.sync');
        });
});
