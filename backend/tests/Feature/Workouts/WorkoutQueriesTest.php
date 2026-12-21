<?php

/**
 * The actions behind Progress and last time, called directly: what their
 * endpoints' tests cannot see, the shape they hand to the controllers.
 */

use App\Actions\Workouts\ExerciseHistory;
use App\Actions\Workouts\FindLastSets;
use App\Enums\LoggingType;
use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('reads an exercise\'s history the same way on its page and in the Exercises tab', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create();
    WorkoutSession::factory()->for($user)->withSets($bench, [['reps' => 8]])->create(['started_at' => '2026-11-10T17:00:00Z']);
    WorkoutSession::factory()->for($user)->withSets($bench, [['reps' => 6]])->create(['started_at' => '2026-11-12T17:00:00Z']);
    // Skipped (no set), in progress, deleted: none counts
    SessionExercise::factory()->for(WorkoutSession::factory()->for($user)->state(['started_at' => '2026-11-13T17:00:00Z']), 'session')->for($bench)->create();
    WorkoutSession::factory()->for($user)->open()->withSets($bench, [['reps' => 5]])->create(['started_at' => '2026-11-14T17:00:00Z']);
    WorkoutSession::factory()->for($user)->withSets($bench, [['reps' => 4]])->create(['started_at' => '2026-11-15T17:00:00Z'])->delete();

    $history = app(ExerciseHistory::class);
    $page = $history->since($user, $bench, null);
    [$tab] = $history->doneExercises($user, 4);

    expect(array_map(fn (array $workout) => $workout['session']['started_at'], $page))
        ->toBe(['2026-11-12T17:00:00.000000Z', '2026-11-10T17:00:00.000000Z'])
        ->and(array_map(fn (array $workout) => $workout['session']['id'], $tab['recent']))
        ->toBe(array_map(fn (array $workout) => $workout['session']['id'], $page))
        ->and($tab['workouts'])->toBe(2)
        ->and($page[0]['sets']->first())->toBeInstanceOf(LoggedSet::class);
});

it('reads from a moment on, the moment included', function () {
    $user = User::factory()->create();
    $bench = Exercise::factory()->create();
    WorkoutSession::factory()->for($user)->withSets($bench, [['reps' => 8]])->create(['started_at' => '2026-11-10T17:00:00Z']);
    WorkoutSession::factory()->for($user)->withSets($bench, [['reps' => 6]])->create(['started_at' => '2026-11-12T17:00:00Z']);

    $since = app(ExerciseHistory::class)->since($user, $bench, CarbonImmutable::parse('2026-11-12T17:00:00Z'));

    expect($since)->toHaveCount(1)
        ->and($since[0]['sets']->first()->reps)->toBe(6);
});

it('gives last time of each kind with how the exercise is logged and whether it was timed', function () {
    $user = User::factory()->create();
    $pushUps = Exercise::factory()->create(['logging_type' => LoggingType::Reps]);
    WorkoutSession::factory()->for($user)->withSets($pushUps, [['reps' => 15], ['reps' => 15]])->create(['started_at' => '2026-11-10T17:00:00Z']);
    WorkoutSession::factory()->for($user)->withSets($pushUps, [['reps' => 50, 'duration_seconds' => 72]])->create(['started_at' => '2026-11-12T17:00:00Z']);

    $entries = collect(app(FindLastSets::class)->for($user, [$pushUps->id]))->keyBy(fn (array $entry) => $entry['timed'] ? 'timed' : 'plain');

    expect($entries)->toHaveCount(2)
        ->and($entries['plain']['logging_type'])->toBe(LoggingType::Reps)
        ->and($entries['plain']['sets'])->toHaveCount(2)
        ->and($entries['timed']['sets']->first()->duration_seconds)->toBe(72);
});
