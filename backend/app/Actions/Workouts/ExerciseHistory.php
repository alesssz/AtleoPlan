<?php

namespace App\Actions\Workouts;

use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use App\Support\DbMoment;
use Carbon\CarbonInterface;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * An exercise's history: its sets in each finished workout of the user, the
 * latest first, as Progress reads it. The sets come as they are: the
 * measures, the best set and the comparison are the phone's (compare.ts).
 *
 * Every read goes through SessionExercise::doneBy(), so an exercise's page
 * and the Exercises tab count the same workouts. An exercise in a workout
 * twice gives one workout, its sets in order:
 *
 *     [ "session" => [ "id", "started_at", "plan_name", "day_name" ], "sets" => Collection<LoggedSet> ]
 */
class ExerciseHistory
{
    /** What a history row selects: the session exercise and its workout. */
    private const COLUMNS = 'session_exercises.id, session_exercises.exercise_id, session_exercises.position, workout_sessions.id as session_id, workout_sessions.started_at, workout_sessions.plan_name, workout_sessions.day_name';

    /**
     * The exercises the user did, in a finished workout with at least one
     * set, the latest first, each with when it was last done, in how many
     * workouts, and its latest workouts. One deleted since, or no longer
     * visible, is left out: its page is gone.
     *
     * @param  int  $recent  how many of its latest workouts each one brings
     * @return list<array{exercise: Exercise, last_done_at: string, workouts: int, recent: list<array<string, mixed>>}>
     */
    public function doneExercises(User $user, int $recent): array
    {
        $done = SessionExercise::doneBy($user->id)
            ->groupBy('session_exercises.exercise_id')
            ->selectRaw('session_exercises.exercise_id, max(workout_sessions.started_at) as last_done_at, count(distinct workout_sessions.id) as workouts')
            ->get()
            ->keyBy('exercise_id');

        $exercises = Exercise::visibleTo($user)
            ->whereKey($done->keys())
            ->with(Exercise::CARD_RELATIONS)
            ->get()
            ->sortByDesc(fn (Exercise $exercise) => $done[$exercise->id]->last_done_at)
            ->values();
        $latest = $this->latest($user->id, $exercises->modelKeys(), $recent);

        return $exercises->map(fn (Exercise $exercise) => [
            'exercise' => $exercise,
            'last_done_at' => DbMoment::toJson($done[$exercise->id]->last_done_at),
            'workouts' => (int) $done[$exercise->id]->workouts,
            'recent' => $latest[$exercise->id] ?? [],
        ])->all();
    }

    /**
     * One exercise's workouts since a moment, the latest first.
     *
     * @param  CarbonInterface|null  $from  null for every workout
     * @return list<array<string, mixed>>
     */
    public function since(User $user, Exercise $exercise, ?CarbonInterface $from): array
    {
        $rows = SessionExercise::doneBy($user->id)
            ->where('session_exercises.exercise_id', $exercise->id)
            ->tap(fn (Builder $query) => WorkoutSession::whereStartedBetween($query, $from, null))
            ->selectRaw(self::COLUMNS)
            ->orderByDesc('workout_sessions.started_at')
            ->orderBy('workout_sessions.id')
            ->orderBy('session_exercises.position')
            ->get();

        return $this->workouts($rows);
    }

    /**
     * Each exercise's latest workouts, the latest first, in two queries for
     * any number of exercises: `dense_rank()` numbers each exercise's
     * workouts, an exercise twice in one workout sharing its number.
     *
     * @param  list<int>  $exerciseIds
     * @return array<int, list<array<string, mixed>>> by exercise id
     */
    private function latest(int $userId, array $exerciseIds, int $count): array
    {
        $ranked = SessionExercise::doneBy($userId)
            ->whereIn('session_exercises.exercise_id', $exerciseIds)
            ->selectRaw(self::COLUMNS)
            ->selectRaw('dense_rank() over (partition by session_exercises.exercise_id order by workout_sessions.started_at desc, workout_sessions.id) as recency');
        $rows = DB::query()->fromSub($ranked, 'ranked')
            ->where('recency', '<=', $count)
            ->orderBy('recency')
            ->orderBy('position')
            ->get();

        return $rows->groupBy('exercise_id')->map(fn (Collection $rows) => $this->workouts($rows))->all();
    }

    /**
     * History rows, already in order, as one entry per workout.
     *
     * @param  Collection<int, object>  $rows
     * @return list<array<string, mixed>>
     */
    private function workouts(Collection $rows): array
    {
        $sets = LoggedSet::groupedBySessionExercise($rows->pluck('id'));

        return $rows->groupBy('session_id')->map(function (Collection $group) use ($sets) {
            $first = $group->first();

            return [
                'session' => [
                    'id' => $first->session_id,
                    'started_at' => DbMoment::toJson($first->started_at),
                    'plan_name' => $first->plan_name,
                    'day_name' => $first->day_name,
                ],
                'sets' => $group->flatMap(fn (object $row) => $sets->get($row->id, collect())),
            ];
        })->values()->all();
    }
}
