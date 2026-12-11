<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Laravel's confirmation email, sent by the queue rather than during the
 * request: waiting for the mail server would make signing up with a new
 * address answer later than with a taken one (SignUp). Its look, texts and
 * link are set in FortifyServiceProvider, as for Laravel's own.
 */
class ConfirmAddressEmail extends VerifyEmail implements ShouldQueue
{
    use Queueable;
}
