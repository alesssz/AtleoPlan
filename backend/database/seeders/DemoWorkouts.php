<?php

namespace Database\Seeders;

use App\Actions\Workouts\SaveWorkoutSession;
use App\Enums\LoggingType;
use App\Enums\SetType;
use App\Models\Plan;
use App\Models\PlanDay;
use App\Models\PlanItem;
use App\Models\PlanSet;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Random\Engine\Mt19937;
use Random\Randomizer;

/**
 * Weeks of workouts done with an example plan, written by DemoPlanSeeder for
 * the plans it makes, so history, Progress, Home's calendar and the comparison
 * with last time have something to show. Plans made in the app are never
 * given any:
 *
 * - **A current plan** over the last seven weeks up to yesterday: every three
 *   days when active, every six otherwise;
 * - **An archived plan** over the seven weeks before, every three days: it was
 *   followed before the current ones.
 *
 * Each workout does the plan's next day, so Home then suggests the one after
 * the last. The sets follow the targets, 2.5 kg heavier or a few seconds
 * longer each other time a day comes back; now and then a set is left out, an
 * exercise skipped, a last set one rep short. Never before a plan's start.
 *
 * Written through SaveWorkoutSession, so the workouts are exactly what the API
 * would have saved. Random, but the same plan always gets the same history.
 */
class DemoWorkouts
{
    private const WEEKS = 7;

    /**
     * Each plan of a user starts at its own hour, so two plans' workouts on
     * one day do not overlap. In UTC: an evening, an early morning, a lunch
     * break and a late evening in Europe.
     *
     * @var list<array{0: int, 1: int}>
     */
    private const STARTS = [[17, 15], [6, 10], [11, 30], [19, 0]];

    /** @var list<string|null> one workout in three has a note */
    private const NOTES = [null, null, null, null, null, null, null, null, 'Felt strong today.', 'Slept badly, tired.', 'Busy gym, longer rests.', 'Shoulder a bit stiff.'];

    public function __construct(private SaveWorkoutSession $save) {}

    /**
     * @param  int  $index  the plan's place among the user's, for its hour
     * @return int the workouts written
     */
    public function write(User $user, Plan $plan, int $index): int
    {
        $plan->load('days.items.exercise', 'days.items.sets');
        // A day with no exercises makes an empty workout
        $days = $plan->days->filter(fn (PlanDay $day) => $day->items->isNotEmpty())->values();
        if ($days->isEmpty()) {
            return 0;
        }

        $random = new Randomizer(new Mt19937(crc32($plan->id)));
        $every = $plan->isArchived() || $user->active_plan_id === $plan->id ? 3 : 6;
        [$from, $to] = $plan->isArchived()
            ? [today()->subWeeks(2 * self::WEEKS), today()->subWeeks(self::WEEKS)->subDay()]
            : [today()->subWeeks(self::WEEKS), today()->subDay()];
        // Each plan a day later than the one before, so few days have two
        $date = $from->addDays($index % $every);
        if ($plan->starts_on !== null && $plan->starts_on->greaterThan($date)) {
            $date = $plan->starts_on->copy();
        }
        [$hour, $minute] = self::STARTS[$index % count(self::STARTS)];

        $timesDone = [];
        $written = 0;
        while ($date->lessThanOrEqualTo($to)) {
            $day = $days[$written % $days->count()];
            $timesDone[$day->id] = ($timesDone[$day->id] ?? -1) + 1;
            $start = $date->copy()->setTime($hour, $minute)->addMinutes($random->getInt(-20, 20));

            $this->save->save($user, (string) Str::uuid7(), $this->workout($plan, $day, $start, $timesDone[$day->id], $random));

            $written++;
            $date->addDays($every + ($random->getInt(1, 4) === 1 ? 1 : 0));
        }

        return $written;
    }

    /**
     * The body of PUT /api/sessions/{id}, as the phone would send it.
     *
     * @param  int  $times  how many times this day was done before
     * @return array<string, mixed>
     */
    private function workout(Plan $plan, PlanDay $day, Carbon $start, int $times, Randomizer $random): array
    {
        $clock = $start->copy()->addMinutes(3);
        $exercises = [];

        foreach ($day->items as $item) {
            // An exercise skipped has no sets
            $count = $random->getInt(1, 30) === 1 ? 0 : $item->sets->count();
            if ($count > 2 && $random->getInt(1, 8) === 1) {
                $count--;
            }

            $sets = [];
            foreach ($item->sets->take($count)->values() as $position => $target) {
                $values = $this->values($item, $target, $times, $position === $count - 1, $random);
                // The work, then the rest after it
                $clock->addSeconds($values['duration_seconds'] ?? ($values['distance_meters'] !== null ? intdiv($values['distance_meters'], 3) : 40));
                $sets[] = [
                    'id' => (string) Str::uuid7(),
                    'set_type' => $target->set_type->value,
                    ...$values,
                    'completed_at' => $clock->toIso8601String(),
                ];
                $clock->addSeconds(($item->rest_seconds ?? 90) + $random->getInt(0, 30));
            }

            $exercises[] = [
                'id' => (string) Str::uuid7(),
                'exercise_id' => $item->exercise_id,
                'plan_item_id' => $item->id,
                'superset_group' => $item->superset_group,
                'notes' => null,
                'sets' => $sets,
            ];
            $clock->addMinute();
        }

        $finish = $clock->addMinutes(2);

        return [
            'plan_id' => $plan->id,
            'plan_day_id' => $day->id,
            'plan_name' => $plan->name,
            'day_name' => $day->name,
            'started_at' => $start->toIso8601String(),
            'finished_at' => $finish->toIso8601String(),
            'duration_seconds' => (int) $start->diffInSeconds($finish),
            'feeling' => $random->getInt(3, 5),
            'notes' => self::NOTES[$random->getInt(0, count(self::NOTES) - 1)],
            'exercises' => $exercises,
        ];
    }

    /**
     * One set's values, the fields its exercise's logging type takes
     * (SaveSessionRequest).
     *
     * @param  int  $times  how many times this day was done before
     * @param  bool  $last  the exercise's last set, now and then one rep short
     * @return array{weight_kg: float|null, reps: int|null, duration_seconds: int|null, distance_meters: int|null}
     */
    private function values(PlanItem $item, PlanSet $target, int $times, bool $last, Randomizer $random): array
    {
        $none = ['weight_kg' => null, 'reps' => null, 'duration_seconds' => null, 'distance_meters' => null];
        $weight = $target->target_weight_kg === null ? null : (float) $target->target_weight_kg;
        $warmUp = $target->set_type === SetType::WarmUp;
        // A set to failure has no target
        $min = $target->target_reps_min ?? 8;
        $max = max($min, $target->target_reps_max ?? ($target->target_reps_min === null ? 12 : $min));

        return match ($item->exercise->logging_type) {
            LoggingType::Time => [...$none,
                'weight_kg' => $weight,
                'duration_seconds' => max(5, ($target->target_duration_seconds ?? 30) + 5 * $times + $random->getInt(-5, 5)),
            ],
            LoggingType::Distance => [...$none,
                'weight_kg' => $weight,
                'distance_meters' => $target->target_distance_meters ?? 400,
            ],
            // As fast as possible: the reps asked, in less time each time
            default => $item->for_time ? [...$none,
                'weight_kg' => $weight,
                'reps' => $max,
                'duration_seconds' => max(30, $max * 3 - 6 * $times + $random->getInt(-8, 8)),
            ] : [...$none,
                // A plan never sets the added weight of a reps exercise
                'weight_kg' => $weight === null || $warmUp ? $weight : $weight + 2.5 * intdiv($times, 2),
                'reps' => $warmUp ? $max : max(1, min($max + 2, $random->getInt($min, $max) + ($weight === null ? intdiv($times, 2) : 0)) - ($last && $random->getInt(1, 3) === 1 ? 1 : 0)),
            ],
        };
    }
}
