<?php

/**
 * What a new password must be (Password::defaults() in AppServiceProvider,
 * PasswordAvoidsAccount), at sign-up and at reset alike: 10 to 64
 * characters, every kind of character, not the account's name or address
 * and, in production, not one seen in a data leak.
 */

use App\Models\User;
use App\Providers\AppServiceProvider;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

/**
 * Signs up with the given password.
 */
function signUpWith(string $password): TestResponse
{
    return test()->postJson('/api/auth/register', [
        'name' => 'Ann',
        'email' => 'ann@example.com',
        'password' => $password,
        'password_confirmation' => $password,
    ]);
}

/**
 * Have I Been Pwned's answer for a range, holding the given password seen
 * `$count` times among other hashes.
 */
function pwnedRangeWith(string $password, int $count): string
{
    $suffix = substr(strtoupper(sha1($password)), 5);

    return "0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n{$suffix}:{$count}\r\n00D4F6E8FA6EECAD2A3AA415EEC418D38EC:2";
}

/**
 * A password with every kind of character, padded with lowercase letters to
 * the given length.
 */
function passwordOfLength(int $length): string
{
    return str_pad('Aa1-', $length, 'x');
}

it('wants at least ten characters at sign-up, and at most 64', function () {
    signUpWith(passwordOfLength(AppServiceProvider::PASSWORD_MIN_LENGTH - 1))
        ->assertUnprocessable()
        ->assertJsonPath('errors.password.0', 'The password field must be at least 10 characters.');
    signUpWith(passwordOfLength(AppServiceProvider::PASSWORD_MAX_LENGTH + 1))
        ->assertUnprocessable()
        ->assertJsonPath('errors.password.0', 'The password field must not be greater than 64 characters.');

    signUpWith(passwordOfLength(AppServiceProvider::PASSWORD_MIN_LENGTH))->assertAccepted();
    User::query()->delete();
    signUpWith(passwordOfLength(AppServiceProvider::PASSWORD_MAX_LENGTH))->assertAccepted();
});

it('wants every kind of character', function (string $password, string $message) {
    signUpWith($password)
        ->assertUnprocessable()
        ->assertJsonPath('errors.password.0', $message);
})->with([
    'no uppercase letter' => ['long-enough-pa55', 'The password field must contain at least one uppercase and one lowercase letter.'],
    'no lowercase letter' => ['LONG-ENOUGH-PA55', 'The password field must contain at least one uppercase and one lowercase letter.'],
    'no digit' => ['Long-enough-pass', 'The password field must contain at least one number.'],
    'no symbol' => ['Longenoughpa55', 'The password field must contain at least one symbol.'],
]);

it('counts a space and accented letters', function () {
    signUpWith('Città lunga 2026')->assertAccepted();
});

it('refuses the name or the address in the password, in any case', function (array $account, string $password) {
    test()->postJson('/api/auth/register', $account + [
        'password' => $password,
        'password_confirmation' => $password,
    ])->assertUnprocessable()
        ->assertJsonPath('errors.password.0', 'The password must not contain your name or email address.');
})->with([
    'the name' => [['name' => 'Anna Rossi', 'email' => 'ann@example.com'], 'My-ROSSI-2026'],
    'a word of the address' => [['name' => 'Ann', 'email' => 'anna.rossi@example.com'], 'Anna.2026!xyz'],
]);

it('lets short words of the name and the domain through', function () {
    test()->postJson('/api/auth/register', [
        'name' => 'Ann Li',
        'email' => 'ann@example.com',
        'password' => 'Ann-Li-example-1',
        'password_confirmation' => 'Ann-Li-example-1',
    ])->assertAccepted();
});

it('wants the same at reset, the account\'s name and address included', function (string $password) {
    $user = User::factory()->create(['name' => 'Anna Rossi', 'email' => 'ann@example.com']);

    $this->postJson('/api/auth/reset-password', [
        'token' => Password::createToken($user),
        'email' => 'ann@example.com',
        'password' => $password,
        'password_confirmation' => $password,
    ])->assertUnprocessable()->assertJsonValidationErrors('password');
})->with([
    'too short' => ['Aa1-xxxxx'],
    'no symbol' => ['Longenoughpa55'],
    'the name' => ['Rossi-2026-abc'],
]);

it('asks nobody about leaks outside production', function () {
    Http::fake();

    signUpWith('Long-enough-pa55')->assertAccepted();

    Http::assertNothingSent();
});

describe('in production', function () {
    beforeEach(function () {
        app()->detectEnvironment(fn () => 'production');
        // Skipped by Laravel in tests only while the environment says so
        $this->withoutMiddleware(PreventRequestForgery::class);
    });

    it('refuses a password seen in a leak, sending only the start of its hash', function () {
        Http::fake(['api.pwnedpasswords.com/*' => Http::response(pwnedRangeWith('Password-1234', 3))]);

        signUpWith('Password-1234')
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'The given password has appeared in a data leak. Please choose a different password.');

        Http::assertSent(fn ($request) => $request->url() === 'https://api.pwnedpasswords.com/range/'.substr(strtoupper(sha1('Password-1234')), 0, 5)
            && ! Str::contains($request->url(), 'Password-1234'));
    });

    it('takes a password not in the leaks', function () {
        Http::fake(['api.pwnedpasswords.com/*' => Http::response(pwnedRangeWith('another-one-entirely', 3))]);

        signUpWith('Long-enough-pa55')->assertAccepted();
    });

    it('lets the password through when the leak service does not answer', function () {
        Http::fake(fn () => throw new ConnectionException('No answer'));

        signUpWith('Long-enough-pa55')->assertAccepted();
    });
});
