<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyGithubWebhookSignature
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = config('services.github.webhook_secret');

        if (! is_string($secret) || $secret === '') {
            return response()->json([
                'message' => 'Secret webhook GitHub belum dikonfigurasi.',
            ], 500);
        }

        $signature = $request->header('X-Hub-Signature-256');

        if (! is_string($signature) || ! str_starts_with($signature, 'sha256=')) {
            return response()->json([
                'message' => 'Signature webhook GitHub tidak ditemukan atau format tidak valid.',
            ], 401);
        }

        $expected = 'sha256='.hash_hmac('sha256', $request->getContent(), $secret);

        if (! hash_equals($expected, $signature)) {
            return response()->json([
                'message' => 'Signature webhook GitHub tidak cocok.',
            ], 401);
        }

        return $next($request);
    }
}
