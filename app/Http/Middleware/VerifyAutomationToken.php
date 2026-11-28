<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyAutomationToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $configuredToken = config('services.portfolio.automation_token');

        if (! is_string($configuredToken) || $configuredToken === '') {
            return response()->json([
                'message' => 'Token otomasi server belum dikonfigurasi.',
            ], 500);
        }

        $providedToken = $request->bearerToken();

        if (! is_string($providedToken) || $providedToken === '' || ! hash_equals($configuredToken, $providedToken)) {
            return response()->json([
                'message' => 'Token otomasi tidak valid.',
            ], 401);
        }

        return $next($request);
    }
}
