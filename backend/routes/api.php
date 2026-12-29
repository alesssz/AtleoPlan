<?php

/**
 * The JSON API of the React app, under /api, authenticated with Sanctum's
 * session cookie. Sign-in, sign-out and password reset are Fortify's, under
 * /api/auth (config/fortify.php); sign-up is here, beside them.
 */

use App\Http\Controllers\CurrentUserController;
use App\Http\Controllers\EmailVerificationController;
use App\Http\Controllers\EquipmentController;
use App\Http\Controllers\ExerciseController;
use App\Http\Controllers\ExercisePhotoController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\MuscleController;
use App\Http\Controllers\PlanController;
use App\Http\Controllers\ProgressController;
use App\Http\Controllers\SignUpController;
use App\Http\Controllers\WorkoutSessionController;
use App\Http\Middleware\RequirePasswordAccounts;
use Illuminate\Support\Facades\Route;

// Public: proves the whole chain answers (browser → Vite or Caddy → Laravel);
// shown on Profile (frontend/src/api/health.ts)
Route::get('/health', fn () => response()->json(['status' => 'ok']))->name('health');

// Public: which ways of signing in the sign-in screens offer
Route::get('/auth/options', fn () => response()->json([
    'passwords' => (bool) config('auth.password_accounts'),
]));

// Where Fortify's would be, with its guard and its limit per address
Route::post('/auth/register', SignUpController::class)
    ->middleware([RequirePasswordAccounts::class, 'guest:'.config('fortify.guard'), 'throttle:fortify']);

// Limits per user (AppServiceProvider::configureRateLimiting()): `api` on
// every route, tighter ones where a request costs disk or many rows
Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    // Open before the address is confirmed: what "Confirm your email" needs
    Route::get('/user', [CurrentUserController::class, 'show']);
    Route::patch('/user/preferences', [CurrentUserController::class, 'updatePreferences']);
    Route::post('/user/verification-email', [EmailVerificationController::class, 'send'])->middleware('throttle:verification-emails');
    Route::post('/user/password-link', [CurrentUserController::class, 'sendPasswordLink'])
        ->middleware([RequirePasswordAccounts::class, 'throttle:password-emails']);

    // Everything else waits for it: 403 until then (EmailVerificationController)
    Route::middleware('verified')->group(function () {
        // The exercise library
        Route::get('/muscles', [MuscleController::class, 'index']);
        Route::get('/equipment', [EquipmentController::class, 'index']);
        Route::apiResource('exercises', ExerciseController::class);
        Route::post('/exercises/{exercise}/duplicate', [ExerciseController::class, 'duplicate'])->middleware('throttle:uploads');
        Route::post('/exercises/{exercise}/photos', [ExercisePhotoController::class, 'store'])->middleware('throttle:uploads');
        Route::put('/exercises/{exercise}/photos', [ExercisePhotoController::class, 'reorder']);
        Route::delete('/exercises/{exercise}/photos/{photo}', [ExercisePhotoController::class, 'destroy'])->whereNumber('photo');
        // The file of a personal exercise's photo, which is on no public disk. Its
        // own limit: a plan's read-ahead asks for all its photos at once
        Route::get('/exercises/{exercise}/photos/{photo}/{size}', [ExercisePhotoController::class, 'show'])
            ->whereNumber('photo')->whereIn('size', ['thumb', 'large', 'original'])->withTrashed()
            ->withoutMiddleware('throttle:api')->middleware('throttle:photo-files')
            ->name('exercises.photos.show');

        // The workout plans
        Route::apiResource('plans', PlanController::class)->middlewareFor(['store', 'update'], 'throttle:plan-saves');
        Route::post('/plans/{plan}/activate', [PlanController::class, 'activate']);
        Route::post('/plans/{plan}/archive', [PlanController::class, 'archive']);
        Route::post('/plans/{plan}/unarchive', [PlanController::class, 'unarchive']);
        Route::post('/plans/{plan}/extend', [PlanController::class, 'extend']);
        Route::post('/plans/{plan}/dismiss-ending', [PlanController::class, 'dismissEnding']);
        Route::get('/plans/{plan}/export', [PlanController::class, 'export']);
        Route::post('/plans/import', [PlanController::class, 'import'])->middleware('throttle:imports');

        // The workouts. No POST: saving is a PUT to the session's own UUID, made on
        // the phone. whereUuid() also keeps 'last-sets' from being read as a
        // session's id
        Route::get('/sessions', [WorkoutSessionController::class, 'index']);
        Route::get('/sessions/last-sets', [WorkoutSessionController::class, 'lastSets']);
        Route::get('/sessions/calendar', [WorkoutSessionController::class, 'calendar']);
        Route::get('/progress/muscle-sets', [ProgressController::class, 'muscleSets']);
        Route::get('/progress/exercises', [ProgressController::class, 'exercises']);
        Route::get('/progress/records', [ProgressController::class, 'records']);
        Route::get('/exercises/{exercise}/sets', [ProgressController::class, 'exerciseSets']);
        Route::get('/sessions/{session}', [WorkoutSessionController::class, 'show'])->whereUuid('session');
        Route::put('/sessions/{session}', [WorkoutSessionController::class, 'save'])->whereUuid('session');
        Route::delete('/sessions/{session}', [WorkoutSessionController::class, 'destroy'])->whereUuid('session');

        Route::get('/home', [HomeController::class, 'show']);
    });
});
