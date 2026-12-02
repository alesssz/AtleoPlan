<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePreferencesRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Password;

/**
 * The signed-in user's own account. It only touches the user asking, so no
 * policy is involved.
 */
class CurrentUserController extends Controller
{
    /**
     * GET /api/user: asked at start-up; the answer decides which screens may
     * open (src/routes/RequireAuth.tsx).
     */
    public function show(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    /**
     * PATCH /api/user/preferences.
     *
     * 204 rather than the updated user: with two changes close together, the
     * first answer could carry the old value of the second, and the app would
     * show it.
     */
    public function updatePreferences(UpdatePreferencesRequest $request): Response
    {
        $request->user()->update($request->validated());

        return response()->noContent();
    }

    /**
     * POST /api/user/password-link: Forgot password's email, for an account
     * made with Google, which has no password. Forgot password is for
     * visitors, and this user is signed in. The link sets the password as a
     * reset does, signing out every device (ResetUserPassword).
     *
     * Nothing is sent to an account that has a password, with the same
     * answer, so a screen that missed the change moves on when it reads the
     * user again. Unlike Forgot password, the broker's one email a minute is
     * told: the user knows their own address has an account.
     */
    public function sendPasswordLink(Request $request): Response
    {
        $user = $request->user();

        if ($user->password === null) {
            $status = Password::broker()->sendResetLink(['email' => $user->email]);
            abort_if($status === Password::RESET_THROTTLED, 429, __($status));
        }

        return response()->noContent();
    }
}
