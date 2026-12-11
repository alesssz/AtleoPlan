<?php

namespace App\Providers;

use App\Models\Exercise;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Routing\Route as RouteDefinition;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Spatie\Translatable\Facades\Translatable;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Requests a minute to the signed-in API. Well above a person's use: Home
     * and the read-ahead of a plan's days make a dozen at once, and a queue of
     * workouts goes one request each.
     */
    public const API_PER_MINUTE = 180;

    /**
     * A personal exercise's photo files a minute: the read-ahead of a plan
     * asks for both sizes of every photo at once.
     */
    public const PHOTO_FILES_PER_MINUTE = 600;

    /**
     * Photo uploads and duplicates, which copy and convert up to five photos
     * each: disk and queue are what an abuse would fill.
     */
    public const UPLOADS_PER_MINUTE = 30;

    public const UPLOADS_PER_DAY = 500;

    /** Plan imports, each up to 420 exercises and 8,400 sets. */
    public const IMPORTS_PER_HOUR = 20;

    /**
     * Plans created or saved. The editor saves on demand, never in a loop;
     * the largest plan allowed takes seconds to validate.
     */
    public const PLAN_SAVES_PER_MINUTE = 10;

    /** "Send the link again" on "Confirm your email": each is an email sent. */
    public const VERIFICATION_EMAILS_PER_HOUR = 6;

    /**
     * "Send the link" for a first password, on Profile: an email each, on top
     * of the broker's one a minute.
     */
    public const PASSWORD_EMAILS_PER_HOUR = 6;

    /** A password's shortest length, at sign-up and reset alike. */
    public const PASSWORD_MIN_LENGTH = 10;

    /**
     * Its longest: bcrypt reads only the first 72 bytes, so with plain
     * letters nothing typed is silently left out.
     */
    public const PASSWORD_MAX_LENGTH = 64;

    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // A text missing in the current language falls back to English, then to
        // any language there is: a personal exercise written only in Italian
        // must not have an empty name for a German reader
        Translatable::fallback(fallbackLocale: 'en', fallbackAny: true);

        $this->configureRateLimiting();
        $this->bindExercises();

        // Every kind of character, a lowercase and an uppercase letter, a
        // digit and a symbol, on top of the length. In production, also not
        // one seen in a data leak: Have I Been Pwned is asked by range, so
        // only the first five characters of the password's SHA-1 leave the
        // server, and an answer that does not come lets the password
        // through. Not in development or tests, which would depend on the
        // network
        Password::defaults(function () {
            $rule = Password::min(self::PASSWORD_MIN_LENGTH)->max(self::PASSWORD_MAX_LENGTH)
                ->mixedCase()->numbers()->symbols();

            return $this->app->isProduction() ? $rule->uncompromised() : $rule;
        });
    }

    /**
     * `{exercise}` finds only what the user may see: someone else's personal
     * exercise is a 404, as one that does not exist. Ids are sequential, so a
     * 403 would tell which personal exercises there are, and a Form Request
     * would check a body against one (its photos, say) before the policy
     * refused it. A route with withTrashed() finds deleted ones too. Here, not
     * in routes/api.php: a cached route file does not run its bind() calls.
     */
    private function bindExercises(): void
    {
        Route::bind('exercise', function (string $id, RouteDefinition $route): Exercise {
            $user = request()->user();
            // Not a number: a 404, not a database error
            if ($user === null || filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) === false) {
                throw (new ModelNotFoundException)->setModel(Exercise::class, [$id]);
            }

            return Exercise::visibleTo($user)
                ->when($route->allowsTrashedBindings(), fn (Builder $query) => $query->withTrashed())
                ->findOrFail($id);
        });
    }

    /**
     * Per user, so that one account cannot slow the others, nor several people
     * behind one address (a gym's Wi-Fi) share a count. The routes are behind
     * `auth:sanctum`, so a user is always there; the address is a fallback.
     * Each limit of a pair has its own key, or the two would share one count.
     */
    private function configureRateLimiting(): void
    {
        $by = fn (Request $request): string => (string) ($request->user()?->getAuthIdentifier() ?? $request->ip());

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(self::API_PER_MINUTE)->by($by($request)));

        RateLimiter::for('photo-files', fn (Request $request) => Limit::perMinute(self::PHOTO_FILES_PER_MINUTE)->by($by($request)));

        RateLimiter::for('uploads', fn (Request $request) => [
            Limit::perMinute(self::UPLOADS_PER_MINUTE)->by('minute:'.$by($request)),
            Limit::perDay(self::UPLOADS_PER_DAY)->by('day:'.$by($request)),
        ]);

        RateLimiter::for('imports', fn (Request $request) => Limit::perHour(self::IMPORTS_PER_HOUR)->by($by($request)));

        RateLimiter::for('plan-saves', fn (Request $request) => Limit::perMinute(self::PLAN_SAVES_PER_MINUTE)->by($by($request)));

        RateLimiter::for('verification-emails', fn (Request $request) => Limit::perHour(self::VERIFICATION_EMAILS_PER_HOUR)->by($by($request)));

        RateLimiter::for('password-emails', fn (Request $request) => Limit::perHour(self::PASSWORD_EMAILS_PER_HOUR)->by($by($request)));
    }
}
