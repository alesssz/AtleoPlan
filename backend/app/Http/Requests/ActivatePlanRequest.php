<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * POST /api/plans/{plan}/activate, with no body; or, for a plan taken up again
 * after its end, the day it starts again, today on the phone's calendar:
 *
 *     { "starts_on": "2026-11-27" }
 */
class ActivatePlanRequest extends FormRequest
{
    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'starts_on' => ['sometimes', 'date_format:Y-m-d'],
        ];
    }
}
