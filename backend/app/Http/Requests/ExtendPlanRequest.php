<?php

namespace App\Http\Requests;

use App\Models\Plan;
use Illuminate\Foundation\Http\FormRequest;

/**
 * POST /api/plans/{plan}/extend: weeks added to the plan's duration, from the
 * notice that it is ending.
 *
 *     { "weeks": 2 }
 */
class ExtendPlanRequest extends FormRequest
{
    /**
     * Up to the longest duration in all.
     *
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        $plan = $this->route('plan');
        $current = $plan instanceof Plan ? ($plan->duration_weeks ?? 0) : 0;

        return [
            'weeks' => ['required', 'integer', 'min:1', 'max:'.(Plan::MAX_DURATION_WEEKS - $current)],
        ];
    }
}
