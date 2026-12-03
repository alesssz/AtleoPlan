<?php

namespace App\Http\Requests;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;

/**
 * GET /api/exercises/{exercise}/sets?from=2026-09-03T00:00:00+02:00: the
 * period's start, the device's midnight; none for every workout.
 */
class ExerciseSetsRequest extends FormRequest
{
    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'from' => ['nullable', 'date'],
        ];
    }

    /** In UTC, as SessionCalendarRequest::span(). */
    public function from(): ?CarbonImmutable
    {
        $from = $this->query('from');

        return $from === null ? null : CarbonImmutable::parse((string) $from)->utc();
    }
}
