<?php

/**
 * `auth.password_accounts` off, as in production, which sends no email: no
 * account is made with a password and no password is reset or chosen by email;
 * signing in with one that exists still works. On, the routes' own tests apply.
 */

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;

uses(RefreshDatabase::class);

it('tells the sign-in screens whether passwords are offered', function () {
    $this->getJson('/api/auth/options')->assertOk()->assertExactJson(['passwords' => true]);

    config(['auth.password_accounts' => false]);

    $this->getJson('/api/auth/options')->assertOk()->assertExactJson(['passwords' => false]);
});

it('refuses signing up with a password when they are off', function () {
    config(['auth.password_accounts' => false]);
    Notification::fake();

    $this->postJson('/api/auth/register', [
        'name' => 'Ann',
        'email' => 'ann@example.com',
        'password' => 'a long and unusual passphrase',
        'password_confirmation' => 'a long and unusual passphrase',
    ])->assertNotFound();

    expect(User::count())->toBe(0);
    Notification::assertNothingSent();
});

it('refuses the password reset when they are off', function () {
    config(['auth.password_accounts' => false]);
    Notification::fake();
    $user = User::factory()->create(['email' => 'ann@example.com']);

    $this->postJson('/api/auth/forgot-password', ['email' => 'ann@example.com'])->assertNotFound();
    $this->postJson('/api/auth/reset-password', [
        'token' => 'any',
        'email' => 'ann@example.com',
        'password' => 'a long and unusual passphrase',
        'password_confirmation' => 'a long and unusual passphrase',
    ])->assertNotFound();

    Notification::assertNothingSent();
    expect($user->fresh()->password)->toBe($user->password);
});

it('refuses Profile\'s link to choose a password when they are off', function () {
    config(['auth.password_accounts' => false]);
    Notification::fake();
    $user = User::factory()->create(['password' => null]);

    $this->actingAs($user)->postJson('/api/user/password-link')->assertNotFound();

    Notification::assertNothingSent();
});

it('still signs in with a password that exists when they are off', function () {
    config(['auth.password_accounts' => false]);
    $user = User::factory()->create(['email' => 'ann@example.com', 'password' => 'a long and unusual passphrase']);

    $this->postJson('/api/auth/login', ['email' => 'ann@example.com', 'password' => 'a long and unusual passphrase'])
        ->assertOk();

    $this->assertAuthenticatedAs($user);
});
