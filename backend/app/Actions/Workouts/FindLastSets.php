<?php

namespace App\Actions\Workouts;

use App\Enums\LoggingType;
use App\Models\LoggedSet;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use App\Support\DbMoment;
use Illuminate\Support\Collection;

/**
 * "Last time" for some exercises: for each, the sets of the last finished, not
 * deleted workout of the user in which it had at least one set, in any plan.
 *
 * **Of each kind.** An exercise done by reps can also be done as fast as
 * possible (a plan item with `for_time`): its sets then have seconds too,
 * "50 in 1:12". Last time's 3 × 15 says nothing about the time to beat, and
 * the other way round, so each kind has its own last time: an exercise done
 * both ways gets two entries, the latest with timed sets and the latest
 * without. The app tells them apart by the sets (a set with seconds).
 *
 * Used twice:
 * - by GET /api/sessions/last-sets, for workout mode's "Last" column, when a
 *   workout starts: the latest workout of all;
 * - by GET /api/sessions/{id}, for the comparison exercise by exercise of
 *   history: `$before` is the workout shown, and only workouts started before
 *   it count, so a workout opened weeks later is compared with what came before
 *   *it*.
 *
 * The answer, one entry per exercise and kind done before, the others left
 * out; the controller writes the sets as the API does:
 *
 *     [ "exercise_id" => 12, "session_id" => "0192…", "started_at" => "…",
 *       "logging_type" => LoggingType, "timed" => bool, "sets" => Collection<LoggedSet> ]
 *
 * Two queries, whatever the number of exercises. The first uses Postgres's
 * `distinct on (exercise_id, timed)` over rows sorted newest first, which
 * keeps the latest row of each exercise and kind.
 */
class FindLastSets
{
    /**
     * @param  list<int>  $exerciseIds
     * @param  WorkoutSession|null  $before  only workouts started before this one; null for any
     * @return list<array{exercise_id: int, session_id: string, started_at: string, logging_type: LoggingType, timed: bool, sets: Collection<int, LoggedSet>}>
     */
    public function for(User $user, array $exerciseIds, ?WorkoutSession $before = null): array
    {
        // The kind: true when one of its sets has seconds (timed, or done as
        // fast as possible)
        $timed = 'exists (select 1 from logged_sets as timed_sets where timed_sets.session_exercise_id = session_exercises.id and timed_sets.duration_seconds is not null)';

        // `distinct on` must repeat the leading `order by` expressions, so
        // the kind appears twice
        $latest = SessionExercise::doneBy($user->id)
            ->join('exercises', 'exercises.id', '=', 'session_exercises.exercise_id')
            ->selectRaw("distinct on (session_exercises.exercise_id, {$timed}) session_exercises.id, session_exercises.exercise_id, workout_sessions.id as session_id, workout_sessions.started_at, exercises.logging_type, {$timed} as timed")
            ->when($before, fn ($query, WorkoutSession $session) => $query
                ->where('workout_sessions.started_at', '<', $session->started_at)
                ->where('workout_sessions.id', '!=', $session->id))
            ->whereIn('session_exercises.exercise_id', $exerciseIds)
            ->orderBy('session_exercises.exercise_id')
            ->orderByRaw($timed)
            ->orderByDesc('workout_sessions.started_at')
            ->orderBy('session_exercises.position')
            ->get();

        $sets = LoggedSet::groupedBySessionExercise($latest->pluck('id'));

        return $latest->map(fn ($row) => [
            'exercise_id' => $row->exercise_id,
            'session_id' => $row->session_id,
            'started_at' => DbMoment::toJson($row->started_at),
            'logging_type' => LoggingType::from($row->logging_type),
            'timed' => (bool) $row->timed,
            'sets' => $sets->get($row->id, collect()),
        ])->values()->all();
    }
}
