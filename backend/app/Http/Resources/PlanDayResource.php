<?php

namespace App\Http\Resources;

use App\Models\PlanDay;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The JSON shape of one day of a plan, inside PlanResource:
 *
 *     { "id": "0192f4a7-…", "name": "Day A – Push", "estimated_minutes": 36, "items": [ … ] }
 *
 * `estimated_minutes` comes with the items (PlanDay::estimatedMinutes(), the
 * same as Home's), on the rest of the user asking; it needs `items.sets`
 * loaded, as every answer with the days does.
 *
 * No `position`: the order of the list is the order of the days, and the
 * editor sends them back in the same way (PlanRequest).
 *
 * @mixin PlanDay
 */
class PlanDayResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'estimated_minutes' => $this->when(
                $this->relationLoaded('items') && $request->user() !== null,
                fn () => $this->estimatedMinutes($request->user()->default_rest_seconds),
            ),
            'items' => PlanItemResource::collection($this->whenLoaded('items')),
        ];
    }
}
