<?php

namespace App\Http\Requests;

use App\Actions\Fortify\PasswordValidationRules;
use App\Enums\Locale;
use Illuminate\Contracts\Validation\Rule as RuleContract;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * POST /api/auth/register.
 *
 *     { "name": "Ann", "email": "ann@example.com", "password": "…",
 *       "password_confirmation": "…", "locale": "it" }
 *
 * No `unique` on the email: an address that has an account is valid here,
 * and SignUp answers it as a new one.
 */
class SignUpRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * @return array<string, array<int, RuleContract|ValidationRule|array<mixed>|string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => $this->passwordRules([$this->input('name'), $this->input('email')]),
            // The app's language
            'locale' => ['sometimes', Rule::enum(Locale::class)],
        ];
    }

    /**
     * Postgres compares text exactly: ANN@x.com and ann@x.com must be one
     * account, as Fortify lowercases the address of signing in.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower($this->input('email'))]);
        }
    }
}
