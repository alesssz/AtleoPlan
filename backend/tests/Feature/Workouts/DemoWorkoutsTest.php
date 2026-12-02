<?php

/**
 * DemoWorkouts: the workouts DemoPlanSeeder writes for its example plans. When
 * they fall, and that each set fits its exercise's logging type.
 */

use App\Enums\LoggingType;
use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\Plan;
use App\Models\PlanDay;
use App\Models\PlanItem;
use App\Models\PlanSet;
use App\Models\User;
use Database\Seeders\DemoWorkouts;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->travelTo(now()->setDate(2026, 12, 2)->setTime(10, 0));
});

/**
 * Two days: the first with an exercise of each logging type, a plate held
 * for a time among them; the second with reps done as fast as possible.
 *
 * @param  array<string, mixed>  $attributes
 */
function demoWorkoutPlan(User $user, array $attributes = []): Plan
{
    $plan = Plan::factory()->for($user)->create($attributes);
    $first = PlanDay::factory()->for($plan)->create(['name' => 'Day A', 'position' => 0]);
    $second = PlanDay::factory()->for($plan)->create(['name' => 'Day B', 'position' => 1]);

    $targets = [
        'weight_reps' => [],
        'reps' => ['target_weight_kg' => null, 'target_reps_min' => 8, 'target_reps_max' => 12],
        'time' => ['target_weight_kg' => '20.000', 'target_reps_min' => null, 'target_reps_max' => null, 'target_duration_seconds' => 30],
        'distance' => ['target_weight_kg' => null, 'target_reps_min' => null, 'target_reps_max' => null, 'target_distance_meters' => 400],
    ];
    foreach (array_keys($targets) as $position => $type) {
        $item = PlanItem::factory()->for($first, 'day')->create([
            'position' => $position,
            'exercise_id' => Exercise::factory()->create(['logging_type' => $type])->id,
        ]);
        PlanSet::factory()->count(3)->sequence(fn ($sequence) => ['position' => $sequence->index])
            ->for($item, 'item')->create($targets[$type]);
    }

    $forTime = PlanItem::factory()->for($second, 'day')->create([
        'for_time' => true,
        'exercise_id' => Exercise::factory()->create(['logging_type' => LoggingType::Reps])->id,
    ]);
    PlanSet::factory()->for($forTime, 'item')->create(['target_weight_kg' => null, 'target_reps_min' => 50, 'target_reps_max' => 50]);

    return $plan;
}

it('gives the active plan seven weeks of workouts up to yesterday, its days in turn', function () {
    $user = User::factory()->create();
    $plan = demoWorkoutPlan($user);
    $user->activePlan()->associate($plan)->save();

    app(DemoWorkouts::class)->write($user, $plan, 0);

    $workouts = $plan->workoutSessions()->orderBy('started_at')->get();
    expect($workouts->count())->toBeGreaterThanOrEqual(12)
        ->and($workouts->first()->started_at->greaterThanOrEqualTo(today()->subWeeks(7)))->toBeTrue()
        ->and($workouts->last()->started_at->lessThan(today()))->toBeTrue()
        ->and($workouts->whereNull('finished_at'))->toBeEmpty();

    $days = $plan->days()->pluck('id')->all();
    foreach ($workouts->values() as $index => $workout) {
        expect($workout->plan_day_id)->toBe($days[$index % 2]);
    }
});

it('writes sets that fit each exercise’s logging type', function () {
    $user = User::factory()->create();
    app(DemoWorkouts::class)->write($user, demoWorkoutPlan($user), 0);

    $sets = LoggedSet::query()->with('sessionExercise.exercise', 'sessionExercise.planItem')->get();
    expect($sets)->not->toBeEmpty();
    foreach ($sets as $set) {
        $exercise = $set->sessionExercise;
        $filled = array_keys(array_filter($set->only(['weight_kg', 'reps', 'duration_seconds', 'distance_meters']), fn ($value) => $value !== null));
        sort($filled);
        $expected = match ($exercise->exercise->logging_type) {
            LoggingType::WeightReps => ['reps', 'weight_kg'],
            LoggingType::Reps => $exercise->planItem->for_time ? ['duration_seconds', 'reps'] : ['reps'],
            LoggingType::Time => ['duration_seconds', 'weight_kg'],
            LoggingType::Distance => ['distance_meters'],
        };
        expect($filled)->toBe($expected);
    }
});

it('puts an archived plan’s workouts before the current ones, and none before a plan’s start', function () {
    $user = User::factory()->create();
    $archived = demoWorkoutPlan($user, ['archived_at' => now()]);
    $started = demoWorkoutPlan($user, ['duration_weeks' => 8, 'starts_on' => today()->subDays(10)]);

    app(DemoWorkouts::class)->write($user, $archived, 0);
    app(DemoWorkouts::class)->write($user, $started, 1);

    expect($archived->workoutSessions()->max('started_at'))->toBeLessThan($started->workoutSessions()->min('started_at'))
        ->and($started->workoutSessions()->min('started_at'))->toBeGreaterThanOrEqual(today()->subDays(10)->toDateTimeString())
        ->and($started->workoutSessions()->count())->toBeGreaterThan(0);
});
