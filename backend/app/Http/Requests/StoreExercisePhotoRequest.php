<?php

namespace App\Http\Requests;

use App\Actions\Exercises\ExercisePhotos;
use App\Models\Exercise;
use App\Rules\PhotoPixels;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\File;
use Illuminate\Validation\Validator;

/**
 * POST /api/exercises/{exercise}/photos: one photo, multipart field `photo`.
 *
 * ExercisePhotos' limits: its types, size and pixels, and its number per
 * exercise.
 *
 * Like every request here, no authorize(): the controller asks the policy.
 */
class StoreExercisePhotoRequest extends FormRequest
{
    /**
     * File::image() judges the content, not the name.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'photo' => ['required', File::image()->types(ExercisePhotos::MIME_TYPES)->max(ExercisePhotos::MAX_KILOBYTES), new PhotoPixels],
        ];
    }

    /**
     * One photo over the limit is refused on the `photo` field, like any
     * other error.
     *
     * @return list<callable(Validator): void>
     */
    public function after(): array
    {
        return [function (Validator $validator) {
            $exercise = $this->route('exercise');

            if ($exercise instanceof Exercise && ExercisePhotos::isFull($exercise)) {
                $validator->errors()->add('photo', __('validation.too_many_photos', ['max' => ExercisePhotos::MAX]));
            }
        }];
    }
}
