<?php

namespace App\Http\Requests;

use App\Enums\LoggingType;
use App\Enums\MuscleRole;
use App\Http\Requests\Concerns\ChecksListLengthsFirst;
use App\Models\Exercise;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * POST /api/exercises: a new personal exercise, texts in the user's language:
 *
 *     {
 *       "name": "Panca mia",
 *       "aliases": ["panca stretta"],
 *       "description": "…",
 *       "instructions": ["Sdraiati sulla panca.", "Abbassa il bilanciere."],
 *       "logging_type": "weight_reps",
 *       "equipment_id": 1,
 *       "youtube_url": "https://youtu.be/…",
 *       "muscles": [{"id": 6, "role": "primary"}, {"id": 17, "role": "secondary"}]
 *     }
 *
 * Only `name` is required. Photos have endpoints of their own
 * (ExercisePhotoController).
 */
class StoreExerciseRequest extends FormRequest
{
    use ChecksListLengthsFirst;

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            ...self::fieldRules(),
            'aliases' => ['nullable', 'array', 'max:'.Exercise::ALIASES_MAX],
            'aliases.*' => ['string', 'max:'.Exercise::ALIAS_MAX, 'distinct'],
            'logging_type' => [Rule::enum(LoggingType::class)],
            'equipment_id' => ['nullable', 'integer', 'exists:equipment,id'],
            // There are 17 muscles
            'muscles' => ['nullable', 'array', 'max:17'],
            // The pivot's primary key allows a muscle once
            'muscles.*.id' => ['required', 'integer', 'distinct', 'exists:muscles,id'],
            'muscles.*.role' => ['required', Rule::enum(MuscleRole::class)],
        ];
    }

    /**
     * The fields a personal exercise has alike in the app and in a plan
     * file (ImportPlanRequest), which names its equipment and muscles by
     * slug instead.
     *
     * @param  string  $prefix  before each field, ending with a dot
     * @return array<string, array<int, mixed>>
     */
    public static function fieldRules(string $prefix = ''): array
    {
        return [
            $prefix.'name' => ['required', 'string', 'max:'.Exercise::NAME_MAX],
            $prefix.'description' => ['nullable', 'string', 'max:'.Exercise::DESCRIPTION_MAX],
            $prefix.'instructions' => ['nullable', 'array', 'max:'.Exercise::STEPS_MAX],
            $prefix.'instructions.*' => ['string', 'max:'.Exercise::STEP_MAX],
            $prefix.'youtube_url' => ['nullable', 'url', 'max:255', 'regex:'.Exercise::YOUTUBE_URL_PATTERN],
        ];
    }
}
