<?php

namespace App\Http\Controllers;

use App\Actions\Auth\SignUp;
use App\Http\Requests\SignUpRequest;
use Illuminate\Http\Response;

/**
 * POST /api/auth/register: 202, whether the address was new or had an
 * account (SignUp). The app's own, not Fortify's, which signs the new user
 * in: then GET /api/user would tell a new address from a taken one.
 */
class SignUpController extends Controller
{
    public function __invoke(SignUpRequest $request, SignUp $signUp): Response
    {
        $signUp->handle($request->validated());

        return response()->noContent(Response::HTTP_ACCEPTED);
    }
}
