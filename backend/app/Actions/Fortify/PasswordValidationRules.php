<?php

namespace App\Actions\Fortify;

use App\Rules\PasswordAvoidsAccount;
use Illuminate\Contracts\Validation\Rule;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rules\Password;

/**
 * Shared by sign-up and password reset, so the two can never differ.
 */
trait PasswordValidationRules
{
    /**
     * `confirmed` catches a typo in a password nobody can see.
     *
     * @param  array<int, mixed>  $account  the account's name and email address, which the password must not hold
     * @return array<int, Rule|ValidationRule|array<mixed>|string>
     */
    protected function passwordRules(array $account): array
    {
        return ['required', 'string', Password::default(), new PasswordAvoidsAccount($account), 'confirmed'];
    }
}
