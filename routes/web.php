<?php

use App\Http\Controllers\Api\V1\Admin\AchievementController as AdminAchievementController;
use App\Http\Controllers\Api\V1\Admin\ProjectController as AdminProjectController;
use App\Http\Controllers\Api\V1\Admin\QuotationController as AdminQuotationController;
use App\Http\Controllers\Api\V1\Admin\ServiceAddonController as AdminServiceAddonController;
use App\Http\Controllers\Api\V1\Admin\ServicePackageController as AdminServicePackageController;
use App\Http\Controllers\Api\V1\ChatController as ApiChatController;
use App\Http\Controllers\Api\V1\ServicePricingController as ApiServicePricingController;
use App\Http\Controllers\Auth\SocialiteController;
use App\Http\Controllers\Web\AchievementController;
use App\Http\Controllers\Web\AdminController;
use App\Http\Controllers\Web\ChatController;
use App\Http\Controllers\Web\HomeController;
use App\Http\Controllers\Web\PortfolioController;
use App\Http\Controllers\Web\ServicePricingController;
use Illuminate\Support\Facades\Route;

// Public Inertia Pages (Bahasa Indonesia)
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/portfolio', [PortfolioController::class, 'index'])->name('portfolio.index');
Route::get('/portfolio/{slug}', [PortfolioController::class, 'show'])->name('portfolio.show');
Route::get('/achievements', [AchievementController::class, 'index'])->name('achievements.index');
Route::get('/services', [ServicePricingController::class, 'index'])->name('services.index');
Route::get('/chat', [ChatController::class, 'index'])->name('chat.index');

// Owner Admin Dashboard
Route::get('/admin', [AdminController::class, 'index'])
    ->middleware(['auth', 'owner'])
    ->name('admin.dashboard');

// OAuth Google & GitHub Authentication
Route::prefix('auth')->group(function (): void {
    Route::get('/{provider}/redirect', [SocialiteController::class, 'redirect'])
        ->whereIn('provider', ['google', 'github'])
        ->name('oauth.redirect');

    Route::get('/{provider}/callback', [SocialiteController::class, 'callback'])
        ->whereIn('provider', ['google', 'github'])
        ->name('oauth.callback');
});

Route::post('/logout', [SocialiteController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

// Session-Authenticated & Admin JSON Endpoints
Route::prefix('api/v1')->group(function (): void {
    Route::post('/pricing/pending', [ApiServicePricingController::class, 'savePendingQuotation'])
        ->middleware('throttle:pricing-estimate')
        ->name('api.pricing.pending');

    Route::middleware('auth')->group(function (): void {
        Route::get('/me', [SocialiteController::class, 'me'])->name('api.me');

        Route::get('/quotations', [ApiServicePricingController::class, 'quotations'])->name('api.quotations.index');
        Route::post('/quotations', [ApiServicePricingController::class, 'storeQuotation'])->name('api.quotations.store');

        // Private Chat Room
        Route::prefix('chat')->group(function (): void {
            Route::get('/rooms', [ApiChatController::class, 'rooms'])->name('api.chat.rooms.index');
            Route::post('/rooms', [ApiChatController::class, 'storeRoom'])->name('api.chat.rooms.store');
            Route::get('/rooms/{room:uuid}/messages', [ApiChatController::class, 'messages'])->name('api.chat.messages.index');
            Route::post('/rooms/{room:uuid}/messages', [ApiChatController::class, 'sendMessage'])
                ->middleware('throttle:chat')
                ->name('api.chat.messages.store');
            Route::post('/rooms/{room:uuid}/read', [ApiChatController::class, 'markAsRead'])->name('api.chat.rooms.read');
            Route::patch('/rooms/{room:uuid}/status', [ApiChatController::class, 'updateStatus'])->name('api.chat.rooms.status');
            Route::delete('/messages/{message}', [ApiChatController::class, 'deleteMessage'])->name('api.chat.messages.destroy');
        });

        // Owner Admin Endpoints
        Route::prefix('admin')
            ->middleware('owner')
            ->group(function (): void {
                Route::get('/projects', [AdminProjectController::class, 'index'])->name('api.admin.projects.index');
                Route::post('/projects', [AdminProjectController::class, 'store'])->name('api.admin.projects.store');
                Route::patch('/projects/{project}', [AdminProjectController::class, 'update'])->name('api.admin.projects.update');
                Route::delete('/projects/{project}', [AdminProjectController::class, 'destroy'])->name('api.admin.projects.destroy');
                Route::post('/projects/sync-now', [AdminProjectController::class, 'syncNow'])->name('api.admin.projects.sync');
                Route::get('/sync-logs', [AdminProjectController::class, 'syncLogs'])->name('api.admin.sync_logs');

                Route::get('/achievements', [AdminAchievementController::class, 'index'])->name('api.admin.achievements.index');
                Route::post('/achievements', [AdminAchievementController::class, 'store'])->name('api.admin.achievements.store');
                Route::patch('/achievements/{achievement}', [AdminAchievementController::class, 'update'])->name('api.admin.achievements.update');
                Route::delete('/achievements/{achievement}', [AdminAchievementController::class, 'destroy'])->name('api.admin.achievements.destroy');

                Route::get('/service-packages', [AdminServicePackageController::class, 'index'])->name('api.admin.packages.index');
                Route::post('/service-packages', [AdminServicePackageController::class, 'store'])->name('api.admin.packages.store');
                Route::patch('/service-packages/{servicePackage}', [AdminServicePackageController::class, 'update'])->name('api.admin.packages.update');
                Route::delete('/service-packages/{servicePackage}', [AdminServicePackageController::class, 'destroy'])->name('api.admin.packages.destroy');

                Route::get('/service-addons', [AdminServiceAddonController::class, 'index'])->name('api.admin.addons.index');
                Route::post('/service-addons', [AdminServiceAddonController::class, 'store'])->name('api.admin.addons.store');
                Route::patch('/service-addons/{serviceAddon}', [AdminServiceAddonController::class, 'update'])->name('api.admin.addons.update');
                Route::delete('/service-addons/{serviceAddon}', [AdminServiceAddonController::class, 'destroy'])->name('api.admin.addons.destroy');

                Route::get('/quotations', [AdminQuotationController::class, 'index'])->name('api.admin.quotations.index');
                Route::patch('/quotations/{quotation}/status', [AdminQuotationController::class, 'updateStatus'])->name('api.admin.quotations.status');
            });
    });
});
