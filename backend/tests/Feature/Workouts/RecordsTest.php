<?php

/**
 * GET /api/progress/records and FindRecords: the personal records of D2.8,
 * kind by kind for each logging type, which sets count, and when a record is
 * broken.
 */

use App\Enums\LoggingType;
use App\Enums\SetType;
use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

/**
 * A finished workout on that day of November 2026 with these sets of one
 * exercise, in order.
 *
 * @param  list<array<string, mixed>>  $sets  each set's columns over the factory's 80 kg × 8
 * @param  array<string, mixed>  $attributes  columns of the session
 */
function recordsWorkout(User $user, Exercise $exercise, int $day, array $sets, array $attributes = []): WorkoutSession
{
    $session = WorkoutSession::factory()->for($user)->create(['started_at' => sprintf('2026-11-%02dT17:00:00Z', $day), ...$attributes]);
    $row = SessionExercise::factory()->for($session, 'session')->for($exercise)->create();
    foreach ($sets as $position => $values) {
        LoggedSet::factory()->for($row)->create(['position' => $position, ...$values]);
    }

    return $session;
}

/** The records of one exercise, as "kind: values", for short comparisons. */
function recordsOf(TestResponse $response, Exercise $exercise): array
{
    $entry = collect($response->json('data.exercises'))->firstWhere('exercise.id', $exercise->id);

    return collect($entry['records'] ?? [])->mapWithKeys(fn (array $record) => [
        $record['kind'] => implode(' ', array_filter([
            $record['set']['weight_kg'] === null ? null : 'w'.(float) $record['set']['weight_kg'],
            $record['set']['reps'] === null ? null : 'r'.$record['set']['reps'],
            $record['set']['duration_seconds'] === null ? null : 's'.$record['set']['duration_seconds'],
            $record['set']['distance_meters'] === null ? null : 'm'.$record['set']['distance_meters'],
        ])).' on '.substr($record['session']['started_at'], 8, 2),
    ])->all();
}

/** The records broken, latest first, as "exercise kind day". */
function brokenOf(TestResponse $response): array
{
    return collect($response->json('data.recent'))
        ->map(fn (array $record) => $record['exercise']['name'].' '.$record['kind'].' '.substr($record['session']['started_at'], 8, 2))
        ->all();
}

it('keeps the heaviest weight and the best estimated one-rep max of weight × reps, warm-ups left out', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    recordsWorkout($user, $bench, 1, [['weight_kg' => 80, 'reps' => 8]]);
    // 85 × 5: heavier, but its estimate (99.2) is below 80 × 8's (101.3)
    recordsWorkout($user, $bench, 3, [['weight_kg' => 85, 'reps' => 5]]);
    // 82.5 × 8: the best estimate (104.5); a warm-up at 100 counts for nothing
    recordsWorkout($user, $bench, 5, [['set_type' => SetType::WarmUp, 'weight_kg' => 100, 'reps' => 1], ['weight_kg' => 82.5, 'reps' => 8]]);

    $response = $this->actingAs($user)->getJson('/api/progress/records')->assertOk();

    expect(recordsOf($response, $bench))->toBe(['e1rm' => 'w82.5 r8 on 05', 'heaviest' => 'w85 r5 on 03'])
        ->and(brokenOf($response))->toBe(['Bench e1rm 05', 'Bench heaviest 03']);
});

it('keeps the most reps and the heaviest added weight of reps', function () {
    $user = User::factory()->create();
    $pullups = Exercise::factory()->create(['name' => 'Pull-ups', 'logging_type' => LoggingType::Reps]);
    recordsWorkout($user, $pullups, 1, [['weight_kg' => null, 'reps' => 10]]);
    recordsWorkout($user, $pullups, 3, [['weight_kg' => 5, 'reps' => 6], ['weight_kg' => null, 'reps' => 12]]);
    recordsWorkout($user, $pullups, 5, [['weight_kg' => 10, 'reps' => 4]]);

    $response = $this->actingAs($user)->getJson('/api/progress/records');

    // The first added weight sets the record without breaking one
    expect(recordsOf($response, $pullups))->toBe(['most_reps' => 'r12 on 03', 'heaviest' => 'w10 r4 on 05'])
        ->and(brokenOf($response))->toBe(['Pull-ups heaviest 05', 'Pull-ups most_reps 03']);
});

it('keeps the longest and the heaviest of time and distance', function () {
    $user = User::factory()->create();
    $pinch = Exercise::factory()->create(['name' => 'Pinch', 'logging_type' => LoggingType::Time]);
    $walk = Exercise::factory()->create(['name' => 'Walk', 'logging_type' => LoggingType::Distance]);
    recordsWorkout($user, $pinch, 1, [['weight_kg' => 20, 'reps' => null, 'duration_seconds' => 45]]);
    recordsWorkout($user, $pinch, 3, [['weight_kg' => 15, 'reps' => null, 'duration_seconds' => 60]]);
    recordsWorkout($user, $walk, 2, [['weight_kg' => 24, 'reps' => null, 'distance_meters' => 400]]);
    recordsWorkout($user, $walk, 4, [['weight_kg' => 32, 'reps' => null, 'distance_meters' => 500]]);

    $response = $this->actingAs($user)->getJson('/api/progress/records');

    expect(recordsOf($response, $pinch))->toBe(['longest' => 'w15 s60 on 03', 'heaviest' => 'w20 s45 on 01'])
        ->and(recordsOf($response, $walk))->toBe(['longest' => 'w32 m500 on 04', 'heaviest' => 'w32 m500 on 04'])
        ->and(brokenOf($response))->toBe(['Walk longest 04', 'Walk heaviest 04', 'Pinch longest 03']);
});

it('keeps reps done for time apart: the most reps, then the fastest', function () {
    $user = User::factory()->create();
    $burpees = Exercise::factory()->create(['name' => 'Burpees', 'logging_type' => LoggingType::Reps]);
    recordsWorkout($user, $burpees, 1, [['weight_kg' => null, 'reps' => 50, 'duration_seconds' => 150]]);
    // Plain sets: their own record, nothing to do with the timed ones
    recordsWorkout($user, $burpees, 3, [['weight_kg' => null, 'reps' => 20]]);
    recordsWorkout($user, $burpees, 5, [['weight_kg' => null, 'reps' => 50, 'duration_seconds' => 140]]);
    // More reps, slower: still the better
    recordsWorkout($user, $burpees, 7, [['weight_kg' => null, 'reps' => 60, 'duration_seconds' => 200]]);

    $response = $this->actingAs($user)->getJson('/api/progress/records');

    expect(recordsOf($response, $burpees))->toBe(['most_reps' => 'r20 on 03', 'fastest' => 'r60 s200 on 07'])
        ->and(brokenOf($response))->toBe(['Burpees fastest 07', 'Burpees fastest 05']);
});

it('keeps the first time a best was reached, and breaks nothing with a tie', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    recordsWorkout($user, $bench, 1, [['weight_kg' => 80, 'reps' => 8]]);
    recordsWorkout($user, $bench, 3, [['weight_kg' => 80, 'reps' => 8]]);

    $response = $this->actingAs($user)->getJson('/api/progress/records');

    expect(recordsOf($response, $bench))->toBe(['e1rm' => 'w80 r8 on 01', 'heaviest' => 'w80 r8 on 01'])
        ->and(brokenOf($response))->toBe([]);
});

it('counts a record broken twice in one workout once, with its best set', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    recordsWorkout($user, $bench, 1, [['weight_kg' => 80, 'reps' => 5]]);
    recordsWorkout($user, $bench, 3, [['weight_kg' => 85, 'reps' => 5], ['weight_kg' => 90, 'reps' => 3]]);

    $broken = collect($this->actingAs($user)->getJson('/api/progress/records')->json('data.recent'))->where('kind', 'heaviest');

    expect($broken)->toHaveCount(1)
        ->and((float) $broken->first()['set']['weight_kg'])->toBe(90.0);
});

it('leaves out workouts in progress, deleted or someone else\'s, and deleted exercises', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    $gone = Exercise::factory()->create();
    recordsWorkout($user, $bench, 1, [['weight_kg' => 80, 'reps' => 8]]);
    recordsWorkout($user, $bench, 3, [['weight_kg' => 120, 'reps' => 8]], ['finished_at' => null, 'duration_seconds' => null]);
    recordsWorkout($user, $bench, 4, [['weight_kg' => 120, 'reps' => 8]])->delete();
    recordsWorkout(User::factory()->create(), $bench, 5, [['weight_kg' => 120, 'reps' => 8]]);
    recordsWorkout($user, $gone, 6, [['weight_kg' => 120, 'reps' => 8]]);
    $gone->delete();

    $response = $this->actingAs($user)->getJson('/api/progress/records');

    expect($response->json('data.exercises.*.exercise.id'))->toBe([$bench->id])
        ->and(recordsOf($response, $bench))->toBe(['e1rm' => 'w80 r8 on 01', 'heaviest' => 'w80 r8 on 01']);
});

it('lists the exercise with the latest record first', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    $squat = Exercise::factory()->create(['name' => 'Squat']);
    recordsWorkout($user, $bench, 5, [['weight_kg' => 80, 'reps' => 8]]);
    recordsWorkout($user, $squat, 1, [['weight_kg' => 100, 'reps' => 5]]);

    expect($this->actingAs($user)->getJson('/api/progress/records')->json('data.exercises.*.exercise.name'))->toBe(['Bench', 'Squat']);
});

it('answers 401 to a visitor', function () {
    $this->getJson('/api/progress/records')->assertUnauthorized();
});

it('breaks nothing in the first workout, a heavier second set included', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    recordsWorkout($user, $bench, 1, [['weight_kg' => 80, 'reps' => 8], ['weight_kg' => 90, 'reps' => 8]]);

    expect(brokenOf($this->actingAs($user)->getJson('/api/progress/records')))->toBe([]);
});

// --- Records with last time, and those a workout broke ---------------------------------

it('sends with last time the bests a set must beat, each kind with its own last time', function () {
    $user = User::factory()->create();
    $burpees = Exercise::factory()->create(['name' => 'Burpees', 'logging_type' => LoggingType::Reps]);
    $bench = Exercise::factory()->create(['name' => 'Bench']);
    $never = Exercise::factory()->create();
    recordsWorkout($user, $burpees, 1, [['weight_kg' => null, 'reps' => 20]]);
    recordsWorkout($user, $burpees, 3, [['weight_kg' => null, 'reps' => 50, 'duration_seconds' => 140]]);
    recordsWorkout($user, $bench, 2, [['weight_kg' => 80, 'reps' => 8]]);

    $entries = collect($this->actingAs($user)->getJson("/api/sessions/last-sets?exercises={$burpees->id},{$bench->id},{$never->id}")->assertOk()->json('data'));

    $kinds = fn (int $id, bool $timed) => $entries->first(fn (array $entry) => $entry['exercise_id'] === $id && collect($entry['sets'])->contains(fn (array $set) => $set['duration_seconds'] !== null) === $timed)['bests'];
    expect(collect($kinds($burpees->id, false))->pluck('kind')->all())->toBe(['most_reps'])
        ->and(collect($kinds($burpees->id, true))->pluck('kind')->all())->toBe(['fastest'])
        ->and(collect($kinds($bench->id, false))->pluck('kind')->sort()->values()->all())->toBe(['e1rm', 'heaviest'])
        ->and($kinds($bench->id, false)[0]['set']['reps'])->toBe(8)
        ->and($entries->pluck('exercise_id')->contains($never->id))->toBeFalse();
});

it('gives a workout the records it broke, none the first time', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create();
    $first = recordsWorkout($user, $bench, 1, [['weight_kg' => 80, 'reps' => 8]]);
    $better = recordsWorkout($user, $bench, 3, [['weight_kg' => 85, 'reps' => 8], ['weight_kg' => 90, 'reps' => 2]]);

    $this->actingAs($user)->getJson("/api/sessions/{$first->id}")->assertOk()->assertJsonPath('meta.records', []);
    $records = collect($this->actingAs($user)->getJson("/api/sessions/{$better->id}")->json('meta.records'))->keyBy('kind');

    expect($records->keys()->sort()->values()->all())->toBe(['e1rm', 'heaviest'])
        ->and($records['e1rm']['exercise_id'])->toBe($bench->id)
        ->and((float) $records['e1rm']['set']['weight_kg'])->toBe(85.0)
        ->and((float) $records['heaviest']['set']['weight_kg'])->toBe(90.0);
});
