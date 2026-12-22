<?php

namespace App\Actions\Workouts;

use App\Http\Resources\PlanResource;
use App\Http\Resources\WorkoutSessionResource;
use App\Models\PlanDay;
use App\Models\User;
use App\Models\WorkoutSession;

/**
 * Everything Home shows, in one answer, for GET /api/home:
 *
 *     {
 *       "active_plan": { …PlanResource, without days… } or null,
 *       "days": [{ "id": "0192…", "name": "Day A – Push", "exercises": 5, "estimated_minutes": 62 }, …],
 *       "suggested_day_id": "0192…" or null,
 *       "last_day": { "id": "0192…", "name": "Day A – Push", "finished_at": "…" } or null,
 *       "open_session": { …WorkoutSessionResource… } or null,
 *       "recent_sessions": [{ …WorkoutSessionResource with totals… }, …]
 *     }
 *
 * - **The suggested day** is Plan::suggestedDay(), from the last day done,
 *   read once for it and for `last_day` ("last time you did Day 1").
 * - **The estimated duration** of a day is PlanDay::estimatedMinutes(), as on
 *   the plan's page.
 * - **The session left open** is the most recent one not finished: Home offers
 *   to resume it. Two phones offline may each have opened one.
 * - **The recent sessions** are the finished ones of the last 32 days, with
 *   their totals: the app picks this month's and this week's in the device's
 *   own time zone, for the calendar it opens on. 32 days cover a whole month
 *   in any zone, with a day to spare for a phone's clock.
 */
class HomeSummary
{
    private const RECENT_DAYS = 32;

    /**
     * @return array<string, mixed> what GET /api/home sends in `data`
     */
    public function for(User $user): array
    {
        // Enough to count and estimate, without the exercises themselves
        $plan = $user->activePlan()->withCount('days')->with('days.items.sets')->first();
        $lastDayId = $plan?->lastDoneDayId();
        $suggested = $plan?->dayAfter($lastDayId);
        $open = $user->workoutSessions()->finished(false)->latest('started_at')->first();

        return [
            // Without its days, which follow in Home's own shape; days_count stays
            'active_plan' => $plan ? new PlanResource($plan->withoutRelations()) : null,
            'days' => $plan ? $plan->days->map(fn (PlanDay $day) => [
                'id' => $day->id,
                'name' => $day->name,
                'exercises' => $day->items->count(),
                'estimated_minutes' => $day->estimatedMinutes($user->default_rest_seconds),
            ])->values() : [],
            'suggested_day_id' => $suggested?->id,
            'last_day' => $lastDayId === null ? null : $this->lastDay($plan->id, $lastDayId),
            'open_session' => $open ? new WorkoutSessionResource($open) : null,
            'recent_sessions' => WorkoutSessionResource::collection(
                $user->workoutSessions()->finished()->withTotals()
                    ->where('started_at', '>=', now()->subDays(self::RECENT_DAYS))
                    ->latest('started_at')
                    ->get(),
            ),
        ];
    }

    /**
     * "Last time you did Day 1".
     *
     * @return array{id: string, name: string|null, finished_at: mixed}
     */
    private function lastDay(string $planId, string $dayId): array
    {
        // The session's day_name: the name at the time
        $session = WorkoutSession::query()
            ->where('plan_id', $planId)->where('plan_day_id', $dayId)
            ->finished()->latest('started_at')->first(['day_name', 'finished_at']);

        return ['id' => $dayId, 'name' => $session?->day_name, 'finished_at' => $session?->finished_at];
    }
}
