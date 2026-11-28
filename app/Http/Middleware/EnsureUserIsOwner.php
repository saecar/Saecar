<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsOwner
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['message' => 'Autentikasi diperlukan.'], 401);
            }

            return redirect('/chat');
        }

        if (! $user->isOwner()) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['message' => 'Akses ditolak. Khusus pemilik portofolio.'], 403);
            }

            abort(403, 'Akses ditolak. Khusus pemilik portofolio.');
        }

        return $next($request);
    }
}
