<?php

/**
 * Signing up: POST /api/auth/register (SignUpController, App\Actions\Auth\SignUp).
 * A new address and a taken one get the same answer, and nobody is signed in.
 */

use App\Actions\Auth\SignUp;
use App\Enums\Locale;
use App\Models\User;
use App\Notifications\ConfirmAddressEmail;
use App\Notifications\SignUpAttemptEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;

uses(RefreshDatabase::class);

/**
 * A valid sign-up, with the given fields changed: each test states only what
 * it is about.
 *
 * @param  array<string, mixed>  $overrides  the fields to change
 * @return array<string, mixed>
 */
function signUpData(array $overrides = []): array
{
    return $overrides + [
        'name' => 'Ann',
        'email' => 'ann@example.com',
        'password' => 'Long-enough-pa55',
        'password_confirmation' => 'Long-enough-pa55',
    ];
}

describe('a new address', function () {
    it('creates the account and emails the link, signing nobody in', function () {
        Notification::fake();

        $this->postJson('/api/auth/register', signUpData())->assertAccepted()->assertNoContent(202);

        $user = User::where('email', 'ann@example.com')->sole();
        $this->assertGuest();
        $this->getJson('/api/user')->assertUnauthorized();
        Notification::assertSentTo($user, ConfirmAddressEmail::class);
        // Never stored in clear
        expect($user->password)->not->toBe('Long-enough-pa55')
            ->and(Hash::check('Long-enough-pa55', $user->password))->toBeTrue()
            ->and($user->hasVerifiedEmail())->toBeFalse();
    });

    it('saves the language sent by the app', function () {
        $this->postJson('/api/auth/register', signUpData(['locale' => 'de']))->assertAccepted();

        expect(User::sole()->locale)->toBe(Locale::De);
    });

    it('falls back on the language of the request', function () {
        $this->withHeader('Accept-Language', 'it-IT,it;q=0.9')
            ->postJson('/api/auth/register', signUpData())
            ->assertAccepted();

        expect(User::sole()->locale)->toBe(Locale::It);
    });

    it('stores the email in lowercase, so it can sign in again', function () {
        $this->postJson('/api/auth/register', signUpData(['email' => 'ANN@Example.com']))->assertAccepted();

        expect(User::sole()->email)->toBe('ann@example.com');
    });

    it('never lets a request make someone an admin', function () {
        $this->postJson('/api/auth/register', signUpData(['is_admin' => true]))->assertAccepted();

        expect(User::sole()->fresh()->is_admin)->toBeFalse();
    });
});

describe('an address that has an account', function () {
    it('answers as for a new one, and makes no account', function () {
        Notification::fake();
        $owner = User::factory()->create(['email' => 'ann@example.com', 'name' => 'Ann']);
        $password = $owner->password;

        $new = $this->postJson('/api/auth/register', signUpData(['email' => 'bob@example.com']));
        $this->assertGuest();
        $taken = $this->postJson('/api/auth/register', signUpData(['name' => 'Mallory', 'email' => 'ANN@example.com']));

        $taken->assertAccepted();
        expect($taken->getContent())->toBe($new->getContent());
        $this->assertGuest();
        expect(User::where('email', 'ann@example.com')->sole())
            ->name->toBe('Ann')
            ->password->toBe($password);
        Notification::assertSentTo($owner, SignUpAttemptEmail::class);
        Notification::assertNotSentTo($owner, ConfirmAddressEmail::class);
    });

    it('tells the owner, in the account\'s language, with the way to sign in', function () {
        User::factory()->create(['email' => 'ann@example.com', 'locale' => Locale::It]);

        $this->postJson('/api/auth/register', signUpData())->assertAccepted();

        $sent = Mail::mailer('array')->getSymfonyTransport()->messages()->sole();
        $email = $sent->getOriginalMessage();
        expect($sent->getEnvelope()->getRecipients()[0]->getAddress())->toBe('ann@example.com')
            ->and($email->getSubject())->toBe('Hai già un account AtleoPlan')
            ->and($email->getHtmlBody())->toContain('ha provato a creare un account AtleoPlan')
            ->and($email->getTextBody())->toContain('Accedi: http://localhost:5673/login');
    });

    it('tells the owner once a quarter of an hour, however many tries', function () {
        Notification::fake();
        $owner = User::factory()->create(['email' => 'ann@example.com']);

        $this->postJson('/api/auth/register', signUpData())->assertAccepted();
        $this->postJson('/api/auth/register', signUpData())->assertAccepted();
        Notification::assertSentToTimes($owner, SignUpAttemptEmail::class, 1);

        $this->travel(SignUp::NOTICE_EVERY_MINUTES)->minutes();
        $this->postJson('/api/auth/register', signUpData())->assertAccepted();
        Notification::assertSentToTimes($owner, SignUpAttemptEmail::class, 2);
    });

    it('tells a disabled account nothing, with the same answer', function () {
        Notification::fake();
        User::factory()->create(['email' => 'ann@example.com', 'disabled_at' => now()]);

        $this->postJson('/api/auth/register', signUpData())->assertAccepted();

        Notification::assertNothingSent();
    });
});

it('refuses invalid data', function (array $overrides, string $field) {
    $this->postJson('/api/auth/register', signUpData($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);

    expect(User::count())->toBe(0);
})->with([
    'no name' => [['name' => ''], 'name'],
    'not an email' => [['email' => 'not-an-email'], 'email'],
    'short password' => [['password' => 'short', 'password_confirmation' => 'short'], 'password'],
    'different confirmation' => [['password_confirmation' => 'something-else'], 'password'],
    'unknown language' => [['locale' => 'fr'], 'locale'],
]);

it('answers a signed-in user as Fortify did, without signing up', function () {
    $this->actingAs(User::factory()->create())
        ->postJson('/api/auth/register', signUpData(['email' => 'bob@example.com']))
        ->assertRedirect();

    expect(User::where('email', 'bob@example.com')->exists())->toBeFalse();
});
