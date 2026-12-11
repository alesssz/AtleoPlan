<?php

namespace App\Notifications;

use App\Models\User;
use App\Support\ActionEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * To the account of an address someone signed up with (SignUp): the answer
 * on screen is the one of a new address, so this is how its owner learns that
 * no new account was made. Through the queue, as the confirmation email of a
 * new address is, so that neither answers later.
 */
class SignUpAttemptEmail extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * @return array<int, string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        return ActionEmail::make(
            subject: __('You already have an AtleoPlan account'),
            preview: __('No new account was made: sign in with the one you have.'),
            eyebrow: __('Signing up'),
            title: __('You already have an account'),
            intro: __('Someone, hopefully you, tried to create an AtleoPlan account with :email, which already has one. No new account was made: sign in with the one you have.', ['email' => $notifiable->email]),
            email: $notifiable->email,
            button: __('Sign in'),
            url: config('app.frontend_url').'/login',
            note: __('Forgot the password? The sign-in page can send you a link to choose a new one. If it was not you, ignore this email: nothing has changed.'),
        );
    }
}
