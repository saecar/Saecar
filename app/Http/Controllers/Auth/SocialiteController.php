<?php

namespace App\Http\Controllers\Auth;

use App\Enums\OAuthProvider;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\ServicePackage;
use App\Services\OAuthAccountService;
use App\Services\PricingEstimatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;
use Illuminate\Support\Facades\Log;

class SocialiteController extends Controller
{
    public function redirect(string $provider): SymfonyRedirectResponse
    {
        $providerEnum = OAuthProvider::tryFrom($provider);

        if ($providerEnum === null) {
            abort(404);
        }

        return Socialite::driver($providerEnum->value)->redirect();
    }

    public function callback(
        Request $request,
        string $provider,
        OAuthAccountService $accountService,
        PricingEstimatorService $estimatorService,
    ): RedirectResponse {
        $providerEnum = OAuthProvider::tryFrom($provider);

        if ($providerEnum === null) {
            abort(404);
        }

        try {
            $socialiteUser = Socialite::driver($providerEnum->value)->user();
        } catch (\Laravel\Socialite\Two\InvalidStateException $e) {
            Log::error('Socialite InvalidStateException', [
                'provider' => $providerEnum->value,
                'ip' => $request->ip(),
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return redirect()->intended('/chat')->with('error', 'Sesi login kedaluwarsa, silakan coba lagi.');
        }

        $user = $accountService->resolveUser($providerEnum, $socialiteUser, $request->ip());

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        $intendedQuotation = $request->session()->pull('intended_quotation');

        if (is_array($intendedQuotation) && isset($intendedQuotation['package_id'])) {
            $package = ServicePackage::query()
                ->active()
                ->find((int) $intendedQuotation['package_id']);

            if ($package !== null) {
                $addonIds = is_array($intendedQuotation['addon_ids'] ?? null)
                    ? array_map('intval', $intendedQuotation['addon_ids'])
                    : [];

                $notes = is_string($intendedQuotation['client_notes'] ?? null)
                    ? $intendedQuotation['client_notes']
                    : null;

                $quotation = $estimatorService->createQuotationWithChat(
                    client: $user,
                    package: $package,
                    addonIds: $addonIds,
                    clientNotes: $notes,
                );

                return redirect()->to('/chat?room='.$quotation->chatRoom?->uuid);
            }
        }

        return redirect()->intended('/chat');
    }

    public function logout(Request $request): RedirectResponse|JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Berhasil keluar.']);
        }

        return redirect('/');
    }

    public function me(Request $request): UserResource|JsonResponse
    {
        $user = $request->user();

        if ($user === null) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        return UserResource::make($user);
    }
}
