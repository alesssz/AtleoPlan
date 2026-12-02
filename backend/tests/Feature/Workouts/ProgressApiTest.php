<?php

/**
 * GET /api/progress/muscle-sets: the working sets per muscle group of
 * Progress's overview.
 */

use App\Enums\SetType;
use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\Muscle;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/** A week in Rome: Monday 16 to Monday 23 November 2026. */
const ROME_WEEK = 'from=2026-11-16T00:00:00%2B01:00&to=2026-11-23T00:00:00%2B01:00';

/**
 * An exercise with these primary and secondary muscles.
 *
 * @param  list<Muscle>  $primary
 * @param  list<Muscle>  $secondary
 */
function exerciseWorking(array $primary, array $secondary = []): Exercise
{
    $exercise = Exercise::factory()->create();
    foreach ($primary as $muscle) {
        $exercise->muscles()->attach($muscle, ['role' => 'primary']);
    }
    foreach ($secondary as $muscle) {
        $exercise->muscles()->attach($muscle, ['role' => 'secondary']);
    }

    return $exercise;
}

/**
 * A workout started at that moment, with these sets of the exercise.
 *
 * @param  list<SetType>  $types  one set per value
 * @param  array<string, mixed>  $attributes  columns of the session
 */
function setsDone(User $user, Exercise $exercise, string $startedAt, array $types, array $attributes = []): WorkoutSession
{
    $session = WorkoutSession::factory()->for($user)->create(['started_at' => $startedAt, ...$attributes]);
    $row = SessionExercise::factory()->for($session, 'session')->for($exercise)->create();
    foreach ($types as $position => $type) {
        LoggedSet::factory()->for($row)->create(['position' => $position, 'set_type' => $type]);
    }

    return $session;
}

it('counts the working sets of each primary muscle in the span, most first', function () {
    $user = User::factory()->create();
    [$chest, $triceps, $quads, $glutes] = Muscle::factory()->count(4)->create();
    $bench = exerciseWorking([$chest], [$triceps]);
    $squat = exerciseWorking([$quads, $glutes]);

    setsDone($user, $bench, '2026-11-16T17:00:00Z', [SetType::WarmUp, SetType::Normal, SetType::Normal, SetType::Failure]);
    setsDone($user, $squat, '2026-11-18T17:00:00Z', [SetType::Normal, SetType::Drop]);
    setsDone($user, $bench, '2026-11-20T17:00:00Z', [SetType::Normal]);

    $this->actingAs($user)->getJson('/api/progress/muscle-sets?'.ROME_WEEK)
        ->assertOk()
        // Warm-ups and secondary muscles left out; both primaries counted
        ->assertJsonPath('data.0.muscle.id', $chest->id)
        ->assertJsonPath('data.0.sets', 4)
        ->assertJsonPath('data.0.muscle.slug', $chest->slug)
        ->assertJsonCount(3, 'data')
        ->assertJsonPath('data.1.sets', 2)
        ->assertJsonPath('data.2.sets', 2);
});

it('leaves out workouts outside the span, in progress, deleted or someone else\'s', function () {
    $user = User::factory()->create();
    $chest = Muscle::factory()->create();
    $bench = exerciseWorking([$chest]);

    // Sunday 15 at 23:30 in Rome, the week before
    setsDone($user, $bench, '2026-11-15T22:30:00Z', [SetType::Normal]);
    setsDone($user, $bench, '2026-11-17T17:00:00Z', [SetType::Normal], ['finished_at' => null, 'duration_seconds' => null]);
    setsDone($user, $bench, '2026-11-17T17:00:00Z', [SetType::Normal])->delete();
    setsDone(User::factory()->create(), $bench, '2026-11-17T17:00:00Z', [SetType::Normal]);
    setsDone($user, $bench, '2026-11-18T17:00:00Z', [SetType::Normal]);

    $this->actingAs($user)->getJson('/api/progress/muscle-sets?'.ROME_WEEK)
        ->assertOk()
        ->assertJsonPath('data', [['muscle' => ['id' => $chest->id, 'slug' => $chest->slug, 'name' => $chest->name], 'sets' => 1]]);
});

it('takes at most a year and a day, like the calendar', function () {
    $this->actingAs(User::factory()->create())->getJson('/api/progress/muscle-sets?from=2026-01-01T00:00:00Z&to=2027-01-05T00:00:00Z')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('to');
});

it('answers 401 to a visitor', function () {
    $this->getJson('/api/progress/muscle-sets?'.ROME_WEEK)->assertUnauthorized();
});
