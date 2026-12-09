<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ReadsMoments;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;

/**
 * GET /api/exercises/{exercise}/sets?from=2026-09-03T00:00:00+02:00: the
 * period's start, the device's midnight; none for every workout.
 */
class ExerciseSetsRequest extends FormRequest
{
    use ReadsMoments;

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'from' => ['nullable', 'date'],
        ];
    }

    public function from(): ?CarbonImmutable
    {
        return $this->moment('from');
    }
}
