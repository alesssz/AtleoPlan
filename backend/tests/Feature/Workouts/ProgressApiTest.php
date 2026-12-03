<?php

/**
 * Progress's endpoints: GET /api/progress/muscle-sets, the Overview's sets per
 * muscle group; GET /api/progress/exercises, the exercises done; GET
 * /api/exercises/{id}/sets, an exercise's progress.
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

// --- The exercises done, and an exercise's sets -------------------------------------

it('lists the exercises done, the latest first, with when and how often', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench press']);
    $squat = Exercise::factory()->create(['name' => 'Squat']);
    $skipped = Exercise::factory()->create();
    $deleted = Exercise::factory()->create();

    setsDone($user, $bench, '2026-11-02T17:00:00Z', [SetType::Normal]);
    setsDone($user, $bench, '2026-11-20T17:00:00Z', [SetType::Normal]);
    setsDone($user, $squat, '2026-11-10T17:00:00Z', [SetType::Normal]);
    // Added and never done: no sets
    $session = WorkoutSession::factory()->for($user)->create(['started_at' => '2026-11-25T17:00:00Z']);
    SessionExercise::factory()->for($session, 'session')->for($skipped)->create();
    setsDone($user, $deleted, '2026-11-21T17:00:00Z', [SetType::Normal]);
    $deleted->delete();
    // In progress, deleted, someone else's
    setsDone($user, $squat, '2026-11-26T17:00:00Z', [SetType::Normal], ['finished_at' => null, 'duration_seconds' => null]);
    setsDone($user, $squat, '2026-11-27T17:00:00Z', [SetType::Normal])->delete();
    setsDone(User::factory()->create(), $squat, '2026-11-28T17:00:00Z', [SetType::Normal]);

    $this->actingAs($user)->getJson('/api/progress/exercises')
        ->assertOk()
        ->assertJsonPath('data.*.exercise.id', [$bench->id, $squat->id])
        ->assertJsonPath('data.0.exercise.name', 'Bench press')
        ->assertJsonPath('data.0.last_done_at', '2026-11-20T17:00:00.000000Z')
        ->assertJsonPath('data.0.workouts', 2)
        ->assertJsonPath('data.1.workouts', 1)
        // The latest workouts, for how the last went against the one before
        ->assertJsonPath('data.0.recent.*.session.started_at', ['2026-11-20T17:00:00.000000Z', '2026-11-02T17:00:00.000000Z'])
        ->assertJsonPath('data.0.recent.0.sets.0.weight_kg', '80.000');
});

it('sends at most four latest workouts per exercise, an exercise twice in one workout as one', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create();
    foreach ([1, 3, 5, 7, 9] as $day) {
        setsDone($user, $bench, "2026-11-0{$day}T17:00:00Z", [SetType::Normal]);
    }
    $twice = setsDone($user, $bench, '2026-11-20T17:00:00Z', [SetType::Normal]);
    $again = SessionExercise::factory()->for($twice, 'session')->for($bench)->create(['position' => 1]);
    LoggedSet::factory()->for($again)->create(['reps' => 3]);

    $this->actingAs($user)->getJson('/api/progress/exercises')
        ->assertOk()
        ->assertJsonCount(4, 'data.0.recent')
        ->assertJsonPath('data.0.recent.0.session.id', $twice->id)
        ->assertJsonPath('data.0.recent.0.sets.*.reps', [8, 3])
        ->assertJsonPath('data.0.recent.3.session.started_at', '2026-11-05T17:00:00.000000Z');
});

it('gives an exercise\'s sets workout by workout, the latest first, from a moment on', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create();
    $older = setsDone($user, $bench, '2026-10-01T17:00:00Z', [SetType::Normal]);
    $newer = setsDone($user, $bench, '2026-11-20T17:00:00Z', [SetType::WarmUp, SetType::Normal], ['plan_name' => 'Push Pull Legs', 'day_name' => 'Day A']);
    // The same exercise again later in that workout: one entry, its sets after
    $again = SessionExercise::factory()->for($newer, 'session')->for($bench)->create(['position' => 1]);
    LoggedSet::factory()->for($again)->create(['reps' => 3]);
    // In progress, deleted, someone else's
    setsDone($user, $bench, '2026-11-26T17:00:00Z', [SetType::Normal], ['finished_at' => null, 'duration_seconds' => null]);
    setsDone($user, $bench, '2026-11-27T17:00:00Z', [SetType::Normal])->delete();
    setsDone(User::factory()->create(), $bench, '2026-11-28T17:00:00Z', [SetType::Normal]);

    $this->actingAs($user)->getJson("/api/exercises/{$bench->id}/sets")
        ->assertOk()
        ->assertJsonPath('data.*.session.id', [$newer->id, $older->id])
        ->assertJsonPath('data.0.session.plan_name', 'Push Pull Legs')
        ->assertJsonPath('data.0.session.day_name', 'Day A')
        ->assertJsonPath('data.0.sets.*.set_type', ['warm_up', 'normal', 'normal'])
        ->assertJsonPath('data.0.sets.2.reps', 3)
        ->assertJsonPath('data.0.sets.0.weight_kg', '80.000');

    $this->actingAs($user)->getJson("/api/exercises/{$bench->id}/sets?from=2026-11-01T00:00:00%2B01:00")
        ->assertOk()
        ->assertJsonPath('data.*.session.id', [$newer->id]);
});

it('hides someone else\'s personal exercise as if it did not exist', function () {
    $theirs = Exercise::factory()->for(User::factory()->create(), 'owner')->create();

    $this->actingAs(User::factory()->create())->getJson("/api/exercises/{$theirs->id}/sets")->assertNotFound();
});

it('refuses a period start that is not a moment', function () {
    $bench = Exercise::factory()->create();

    $this->actingAs(User::factory()->create())->getJson("/api/exercises/{$bench->id}/sets?from=yesterday-ish")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('from');
});

it('answers 401 to a visitor, for the exercises and their sets', function () {
    $bench = Exercise::factory()->create();

    $this->getJson('/api/progress/exercises')->assertUnauthorized();
    $this->getJson("/api/exercises/{$bench->id}/sets")->assertUnauthorized();
});
