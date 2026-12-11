<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Str;

/**
 * A password must not hold the account's name or address: they are the
 * first words someone who knows the person tries. Each word of the name
 * and of the address before the @ counts, in any case, from four letters
 * or digits: shorter ones ("Ann", "Li") are in too many words to refuse.
 */
class PasswordAvoidsAccount implements ValidationRule
{
    public const MIN_WORD_LENGTH = 4;

    /**
     * @param  array<int, mixed>  $details  the name and the email address, as sent
     */
    public function __construct(private readonly array $details) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        $password = Str::lower($value);
        foreach ($this->words() as $word) {
            if (str_contains($password, $word)) {
                $fail('validation.password_personal')->translate();

                return;
            }
        }
    }

    /**
     * @return array<int, string> lowercased
     */
    private function words(): array
    {
        $words = [];
        foreach ($this->details as $detail) {
            if (! is_string($detail)) {
                continue;
            }
            // A name has no @, and stays whole
            $text = Str::lower(Str::before($detail, '@'));
            foreach (preg_split('/[^\p{L}\p{N}]+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $word) {
                if (mb_strlen($word) >= self::MIN_WORD_LENGTH) {
                    $words[] = $word;
                }
            }
        }

        return array_values(array_unique($words));
    }
}
