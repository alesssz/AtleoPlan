<?php

/**
 * The development accounts of DatabaseSeeder. Its fixed lists are tested in
 * ExerciseLibrarySeedersTest.
 */

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('creates admins ready to sign in', function (string $email, string $password) {
    $this->seed();

    $user = User::firstWhere('email', $email);

    expect($user->is_admin)->toBeTrue()
        ->and($user->hasVerifiedEmail())->toBeTrue();

    $this->postJson('/api/auth/login', compact('email', 'password'))->assertOk();
    $this->assertAuthenticatedAs($user);
})->with([
    ['demo@atleoplan.local', 'atleoplan'],
    ['test@example.com', 'password'],
]);

it('can run again, leaving the accounts already there as they are', function () {
    $demo = User::factory()->create(['name' => 'Ann', 'email' => 'demo@atleoplan.local']);
    $before = $demo->fresh()->getAttributes();

    $this->seed();
    $this->seed();

    expect(User::count())->toBe(2)
        ->and($demo->fresh()->getAttributes())->toBe($before);
});
