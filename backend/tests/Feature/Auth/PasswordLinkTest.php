<?php

/**
 * POST /api/user/password-link: the email that lets an account made with
 * Google choose a first password, asked from Profile while signed in.
 */

use App\Models\SocialAccount;
use App\Models\User;
use App\Notifications\ResetPasswordEmail;
use App\Providers\AppServiceProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

uses(RefreshDatabase::class);

/** An account made with Google: no password. */
function googleOnlyUser(): User
{
    $user = User::factory()->create(['email' => 'ann@example.com', 'password' => null]);
    SocialAccount::factory()->for($user)->create();

    return $user;
}

it('tells the app whether the account has a password and Google', function () {
    $this->actingAs(googleOnlyUser())->getJson('/api/user')
        ->assertJsonPath('data.has_password', false)
        ->assertJsonPath('data.google', true);

    $this->actingAs(User::factory()->create())->getJson('/api/user')
        ->assertJsonPath('data.has_password', true)
        ->assertJsonPath('data.google', false);
});

it('emails an account with no password the link to choose one, which sets it', function () {
    Notification::fake();
    $user = googleOnlyUser();

    $this->actingAs($user)->postJson('/api/user/password-link')->assertNoContent();

    $token = null;
    Notification::assertSentTo($user, ResetPasswordEmail::class, function (ResetPasswordEmail $notification) use (&$token) {
        $token = $notification->token;

        return true;
    });

    // The link opens the reset form, which is for visitors: the app signs
    // out first
    $this->app['auth']->forgetGuards();
    $this->postJson('/api/auth/reset-password', [
        'token' => $token,
        'email' => 'ann@example.com',
        'password' => 'a new long password',
        'password_confirmation' => 'a new long password',
    ])->assertOk();

    expect(Hash::check('a new long password', $user->fresh()->password))->toBeTrue();
});

it('sends nothing to an account that has a password, with the same answer', function () {
    Notification::fake();

    $this->actingAs(User::factory()->create())->postJson('/api/user/password-link')->assertNoContent();

    Notification::assertNothingSent();
});

it('says when a link was sent less than a minute ago', function () {
    Notification::fake();
    $user = googleOnlyUser();

    $this->actingAs($user)->postJson('/api/user/password-link')->assertNoContent();
    $this->actingAs($user)->postJson('/api/user/password-link')
        ->assertTooManyRequests()
        ->assertJsonPath('message', 'Please wait before retrying.');

    Notification::assertSentToTimes($user, ResetPasswordEmail::class, 1);
});

it('sends a few an hour, then 429', function () {
    Notification::fake();
    $user = googleOnlyUser();

    for ($i = 0; $i < AppServiceProvider::PASSWORD_EMAILS_PER_HOUR; $i++) {
        $this->actingAs($user)->postJson('/api/user/password-link')->assertNoContent();
        // Past the broker's one a minute
        $this->travel(61)->seconds();
    }

    $this->actingAs($user)->postJson('/api/user/password-link')->assertTooManyRequests();
    Notification::assertSentToTimes($user, ResetPasswordEmail::class, AppServiceProvider::PASSWORD_EMAILS_PER_HOUR);
});

it('answers 401 to a visitor', function () {
    $this->postJson('/api/user/password-link')->assertUnauthorized();
});
