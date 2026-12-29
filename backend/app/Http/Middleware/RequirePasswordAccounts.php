<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * 404 on the routes that make or reset a password while
 * `auth.password_accounts` is off: as if they did not exist, also for a
 * client that calls them without the app's screens.
 */
class RequirePasswordAccounts
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(config('auth.password_accounts'), Response::HTTP_NOT_FOUND);

        return $next($request);
    }
}
