<?php

namespace App\Http\Requests;

use App\Actions\Exercises\ExercisePhotos;
use App\Http\Requests\Concerns\ChecksListLengthsFirst;
use App\Models\Exercise;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * PUT /api/exercises/{exercise}/photos: the photos' ids in their new order, the
 * cover first:
 *
 *     { "ids": [14, 12, 13] }
 */
class ReorderExercisePhotosRequest extends FormRequest
{
    use ChecksListLengthsFirst;

    /**
     * `present`, not `required`: an empty list is the right order for an
     * exercise with no photos.
     *
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'ids' => ['present', 'array', 'max:'.ExercisePhotos::MAX],
            'ids.*' => ['integer', 'distinct'],
        ];
    }

    /**
     * ExercisePhotos::isWholeOrder().
     *
     * @return list<callable(Validator): void>
     */
    public function after(): array
    {
        return [function (Validator $validator) {
            // Only once `ids` is known to be a list of numbers
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $exercise = $this->route('exercise');

            if ($exercise instanceof Exercise && ! ExercisePhotos::isWholeOrder($exercise, $this->input('ids'))) {
                $validator->errors()->add('ids', __('validation.photo_order'));
            }
        }];
    }
}
