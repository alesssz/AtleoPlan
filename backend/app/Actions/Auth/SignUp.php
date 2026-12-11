<?php

namespace App\Actions\Auth;

use App\Models\User;
use App\Notifications\SignUpAttemptEmail;
use Illuminate\Auth\Events\Registered;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Sign-up. A new address gets an account and the confirmation email; one that
 * has an account gets an email saying so, and no account is made. Nobody is
 * signed in either way, so nothing after the answer can tell the two apart
 * (SignUpController): anyone could otherwise learn who uses the app.
 */
class SignUp
{
    /** One email a quarter of an hour per account: anyone can sign up with someone's address over and over. */
    public const NOTICE_EVERY_MINUTES = 15;

    /**
     * @param  array{name: string, email: string, password: string, locale?: string}  $data  validated by SignUpRequest
     */
    public function handle(array $data): void
    {
        // Hashed even for a taken address, which would otherwise answer
        // sooner; both emails go through the queue for the same reason
        $password = Hash::make($data['password']);
        $owner = User::where('email', $data['email'])->first();

        if ($owner !== null) {
            $this->tellOwner($owner);

            return;
        }

        try {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $password,
                // Else the language of the request (SetLocaleFromRequest)
                'locale' => $data['locale'] ?? app()->getLocale(),
            ]);
        } catch (UniqueConstraintViolationException) {
            // Two sign-ups with one new address at the same moment
            $this->tellOwner(User::where('email', $data['email'])->sole());

            return;
        }

        // Sends the confirmation email (User::sendEmailVerificationNotification())
        event(new Registered($user));
    }

    /**
     * Not to a disabled account, which cannot sign in, all the email offers.
     */
    private function tellOwner(User $owner): void
    {
        if ($owner->disabled_at !== null) {
            return;
        }

        RateLimiter::attempt(
            'sign-up-notice:'.$owner->id,
            1,
            fn () => $owner->notify(new SignUpAttemptEmail),
            self::NOTICE_EVERY_MINUTES * 60,
        );
    }
}
