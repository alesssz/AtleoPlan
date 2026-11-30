<?php

/**
 * The signed-in user's own account: GET /api/user and
 * PATCH /api/user/preferences (app/Http/Controllers/CurrentUserController.php).
 */

use App\Enums\Locale;
use App\Enums\Theme;
use App\Enums\TimerTick;
use App\Enums\TimerTone;
use App\Enums\WeightUnit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('answers 401 to a visitor', function () {
    $this->getJson('/api/user')->assertUnauthorized();
    $this->patchJson('/api/user/preferences', ['theme' => 'light'])->assertUnauthorized();
});

it('returns the signed-in user, without anything secret', function () {
    $user = User::factory()->create(['name' => 'Ann', 'locale' => Locale::It]);

    $this->actingAs($user)->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('data.name', 'Ann')
        ->assertJsonPath('data.locale', 'it')
        ->assertJsonPath('data.theme', 'dark')
        ->assertJsonPath('data.is_admin', false)
        ->assertJsonPath('data.admin_url', null)
        ->assertJsonPath('data.show_rpe', false)
        ->assertJsonPath('data.countdown_seconds', 5)
        ->assertJsonPath('data.timer_tone', 'beeps')
        ->assertJsonPath('data.timer_tick', 'beep')
        ->assertJsonPath('data.timer_volume', 50)
        ->assertJsonMissingPath('data.password')
        ->assertJsonMissingPath('data.remember_token');
});

it('gives an admin the address of the admin panel', function () {
    // The address of this computer's panel, whatever ADMIN_URL says
    config(['app.admin_url' => 'http://localhost:8500/admin']);

    $this->actingAs(User::factory()->admin()->create())->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('data.admin_url', 'http://localhost:8500/admin');
});

it('saves the theme alone, leaving the language as it is', function () {
    $user = User::factory()->create(['locale' => Locale::It]);

    $this->actingAs($user)->patchJson('/api/user/preferences', ['theme' => 'light'])
        ->assertNoContent();

    expect($user->fresh())
        ->theme->toBe(Theme::Light)
        ->locale->toBe(Locale::It);
});

it('saves the language', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->patchJson('/api/user/preferences', ['locale' => 'de'])
        ->assertNoContent();

    expect($user->fresh()->locale)->toBe(Locale::De);
});

it('refuses values outside the lists', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->patchJson('/api/user/preferences', ['theme' => 'pink', 'locale' => 'fr'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['theme', 'locale']);
});

it('ignores anything that is not a preference', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->patchJson('/api/user/preferences', ['theme' => 'light', 'is_admin' => true, 'email' => 'new@example.com'])
        ->assertNoContent();

    expect($user->fresh())
        ->is_admin->toBeFalse()
        ->email->toBe($user->email);
});

it('saves the workout preferences, one at a time', function () {
    $user = User::factory()->create();

    // Each request sends one, as the Profile's rows do
    foreach ([['weight_unit' => 'lb'], ['default_rest_seconds' => 120], ['weight_step' => '1.25'], ['timer_sound' => false], ['timer_tone' => 'tubular_bell'], ['timer_tick' => 'wood'], ['timer_volume' => 80], ['timer_vibration' => false], ['countdown_seconds' => 10], ['show_rpe' => true]] as $change) {
        $this->actingAs($user)->patchJson('/api/user/preferences', $change)->assertNoContent();
    }

    expect($user->fresh())
        ->weight_unit->toBe(WeightUnit::Lb)
        ->default_rest_seconds->toBe(120)
        ->weight_step->toBe('1.25')
        ->timer_sound->toBeFalse()
        ->timer_tone->toBe(TimerTone::TubularBell)
        ->timer_tick->toBe(TimerTick::Wood)
        ->timer_volume->toBe(80)
        ->timer_vibration->toBeFalse()
        ->countdown_seconds->toBe(10)
        ->show_rpe->toBeTrue();
});

it('refuses workout preferences out of range', function () {
    $user = User::factory()->create();

    // A unit not in the list, a rest over 10 minutes, a step too small and
    // one with three decimals, a sound and an RPE switch that are not true
    // or false, a countdown over 30 seconds, a tone the app does not have,
    // a volume over 100
    $this->actingAs($user)->patchJson('/api/user/preferences', ['weight_unit' => 'st', 'default_rest_seconds' => 601, 'weight_step' => 0.1, 'timer_sound' => 'loud', 'show_rpe' => 'maybe', 'countdown_seconds' => 31, 'timer_tone' => 'siren', 'timer_tick' => 'gong', 'timer_volume' => 101])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['weight_unit', 'default_rest_seconds', 'weight_step', 'timer_sound', 'show_rpe', 'countdown_seconds', 'timer_tone', 'timer_tick', 'timer_volume']);
    $this->actingAs($user)->patchJson('/api/user/preferences', ['weight_step' => 1.125])
        ->assertJsonValidationErrors(['weight_step']);

    expect($user->fresh())
        ->weight_unit->toBe(WeightUnit::Kg)
        ->weight_step->toBe('2.50');
});
