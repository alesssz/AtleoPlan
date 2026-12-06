<?php

namespace App\Http\Controllers;

use App\Actions\Workouts\FindRecords;
use App\Enums\MuscleRole;
use App\Enums\SetType;
use App\Http\Requests\ExerciseSetsRequest;
use App\Http\Requests\MuscleSetsRequest;
use App\Http\Resources\ExerciseResource;
use App\Http\Resources\LoggedSetResource;
use App\Http\Resources\MuscleResource;
use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\Muscle;
use App\Models\SessionExercise;
use App\Support\DbMoment;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * Progress's numbers that the phone cannot work out from what it already
 * has. Only the user's own workouts are read; an exercise is checked by its
 * policy, as on its own page.
 */
class ProgressController extends Controller
{
    /**
     * The latest workouts sent with each exercise done, for the phone to say
     * how the last went against the one before (compare.ts). Four, so the one
     * before is found when the last was the other kind (reps done for time
     * among plain ones).
     */
    private const RECENT_WORKOUTS = 4;

    /** Records broken lately, sent with all of them: Home and the Overview show 3. */
    private const RECENT_RECORDS = 10;

    /**
     * An exercise's records in this order: the one that says most about it
     * first, the weight after.
     *
     * @var list<string>
     */
    private const KIND_ORDER = ['e1rm', 'most_reps', 'longest', 'fastest', 'heaviest'];

    /**
     * GET /api/progress/muscle-sets: the working sets per muscle group in a
     * span, most first. A set counts for every primary muscle of its
     * exercise; secondary ones are left out, or a bench press would count as
     * much for the triceps as for the chest. Sets rather than kilograms, which
     * add up unlike exercises and count nothing done with the body alone.
     *
     *     { "data": [ { "muscle": { "id": 3, "slug": "chest", "name": "Petto" }, "sets": 12 } ] }
     */
    public function muscleSets(MuscleSetsRequest $request): JsonResponse
    {
        [$from, $to] = $request->span();

        // Joined to its sets, it counts them: the sets' join leaves the
        // skipped exercises out by itself
        $counts = SessionExercise::doneBy($request->user()->id, withSets: false)
            ->join('logged_sets', 'logged_sets.session_exercise_id', '=', 'session_exercises.id')
            ->join('exercise_muscle', 'exercise_muscle.exercise_id', '=', 'session_exercises.exercise_id')
            ->where('workout_sessions.started_at', '>=', $from)
            ->where('workout_sessions.started_at', '<', $to)
            ->where('exercise_muscle.role', MuscleRole::Primary)
            ->where('logged_sets.set_type', '!=', SetType::WarmUp->value)
            ->groupBy('exercise_muscle.muscle_id')
            ->selectRaw('exercise_muscle.muscle_id, count(*) as sets')
            ->pluck('sets', 'muscle_id');

        $muscles = Muscle::query()->whereKey($counts->keys())->get()
            ->sortByDesc(fn (Muscle $muscle) => $counts[$muscle->id])
            ->values();

        return response()->json(['data' => $muscles->map(fn (Muscle $muscle) => [
            'muscle' => new MuscleResource($muscle),
            'sets' => (int) $counts[$muscle->id],
        ])]);
    }

    /**
     * GET /api/progress/exercises: Progress's Exercises tab, the exercises
     * done in a finished workout with at least one set, the latest first,
     * each with when it was last done, in how many workouts, and its latest
     * workouts as exerciseSets() gives them, from which the phone says how
     * the last went. One deleted since, or no longer visible, is left out:
     * its page is gone.
     *
     *     { "data": [ { "exercise": { …ExerciseResource }, "last_done_at": "…", "workouts": 12, "recent": [ { "session": { … }, "sets": [ … ] } ] } ] }
     */
    public function exercises(Request $request): JsonResponse
    {
        $done = SessionExercise::doneBy($request->user()->id)
            ->groupBy('session_exercises.exercise_id')
            ->selectRaw('session_exercises.exercise_id, max(workout_sessions.started_at) as last_done_at, count(distinct workout_sessions.id) as workouts')
            ->get()
            ->keyBy('exercise_id');

        $exercises = Exercise::visibleTo($request->user())
            ->whereKey($done->keys())
            ->with(Exercise::CARD_RELATIONS)
            ->get()
            ->sortByDesc(fn (Exercise $exercise) => $done[$exercise->id]->last_done_at)
            ->values();
        $recent = $this->recentWorkouts($request->user()->id, $exercises->modelKeys());

        return response()->json(['data' => $exercises->map(fn (Exercise $exercise) => [
            'exercise' => new ExerciseResource($exercise),
            'last_done_at' => DbMoment::toJson($done[$exercise->id]->last_done_at),
            'workouts' => (int) $done[$exercise->id]->workouts,
            'recent' => $recent[$exercise->id] ?? [],
        ])]);
    }

    /**
     * Each exercise's latest workouts, the latest first, in two queries for
     * any number of exercises: `dense_rank()` numbers each exercise's
     * workouts, an exercise twice in one workout sharing its number.
     *
     * @param  list<int>  $exerciseIds
     * @return array<int, list<array<string, mixed>>> by exercise id
     */
    private function recentWorkouts(int $userId, array $exerciseIds): array
    {
        $ranked = SessionExercise::doneBy($userId)
            ->whereIn('session_exercises.exercise_id', $exerciseIds)
            ->selectRaw('session_exercises.id, session_exercises.exercise_id, session_exercises.position, workout_sessions.id as session_id, workout_sessions.started_at, workout_sessions.plan_name, workout_sessions.day_name')
            ->selectRaw('dense_rank() over (partition by session_exercises.exercise_id order by workout_sessions.started_at desc, workout_sessions.id) as recency');
        $rows = DB::query()->fromSub($ranked, 'ranked')
            ->where('recency', '<=', self::RECENT_WORKOUTS)
            ->orderBy('recency')
            ->orderBy('position')
            ->get();
        $sets = LoggedSet::query()->whereIn('session_exercise_id', $rows->pluck('id'))->orderBy('position')->get()->groupBy('session_exercise_id');

        return $rows->groupBy('exercise_id')->map(fn (Collection $workouts) => $workouts->groupBy('session_id')->map(function (Collection $group) use ($sets) {
            $first = $group->first();

            return $this->historyEntry(
                $first->session_id,
                DbMoment::toJson($first->started_at),
                $first->plan_name,
                $first->day_name,
                $group->flatMap(fn (object $row) => $sets[$row->id] ?? []),
            );
        })->values()->all())->all();
    }

    /**
     * GET /api/exercises/{exercise}/sets: an exercise's progress, its sets in
     * each finished workout since `from` (every one without), the latest
     * first. The sets come as they are: the measures, the best set and the
     * comparison are the phone's (compare.ts), as for last time. An exercise
     * in a workout twice gives one entry, its sets in order.
     *
     *     { "data": [ { "session": { "id": "…", "started_at": "…", "plan_name": "…", "day_name": "…" }, "sets": [ … ] } ] }
     */
    public function exerciseSets(ExerciseSetsRequest $request, Exercise $exercise): JsonResponse
    {
        Gate::authorize('view', $exercise);
        $from = $request->from();

        /** @var Collection<int, SessionExercise> $rows */
        $rows = SessionExercise::query()
            ->where('exercise_id', $exercise->id)
            ->whereHas('session', fn (Builder $query) => $query
                ->where('user_id', $request->user()->id)
                ->finished()
                ->when($from, fn (Builder $query) => $query->where('started_at', '>=', $from)))
            ->has('sets')
            ->with(['session', 'sets'])
            ->orderBy('position')
            ->get();

        $workouts = $rows->groupBy('workout_session_id')
            ->sortByDesc(fn (Collection $group) => $group->first()->session->started_at)
            ->values();

        return response()->json(['data' => $workouts->map(function (Collection $group) {
            $session = $group->first()->session;

            return $this->historyEntry(
                $session->id,
                $session->started_at->toJSON(),
                $session->plan_name,
                $session->day_name,
                $group->flatMap(fn (SessionExercise $row) => $row->sets),
            );
        })]);
    }

    /**
     * A workout in an exercise's history, the same for its page and for the
     * Exercises tab's latest workouts.
     *
     * @param  string  $startedAt  in the API's form
     * @param  Collection<int, LoggedSet>  $sets  in order
     * @return array<string, mixed>
     */
    private function historyEntry(string $sessionId, string $startedAt, ?string $planName, ?string $dayName, Collection $sets): array
    {
        return [
            'session' => ['id' => $sessionId, 'started_at' => $startedAt, 'plan_name' => $planName, 'day_name' => $dayName],
            'sets' => LoggedSetResource::collection($sets),
        ];
    }

    /**
     * GET /api/progress/records: the user's personal records (FindRecords),
     * by exercise, the exercise with the latest record first; and the records
     * broken lately, the latest first. A set comes with its values, for the
     * phone to write it in the user's unit; Epley's estimate it works out
     * again, as compare.ts does.
     *
     *     { "data": {
     *         "exercises": [ { "exercise": { …ExerciseResource }, "records": [ { "kind": "e1rm", "set": { … }, "session": { "id": "…", "started_at": "…" } } ] } ],
     *         "recent": [ { "exercise": { … }, "kind": "heaviest", "set": { … }, "session": { … } } ]
     *     } }
     */
    public function records(Request $request, FindRecords $records): JsonResponse
    {
        $user = $request->user();
        $current = collect($records->current($user));
        $recent = collect($records->recent($user, self::RECENT_RECORDS));
        // Someone's own exercise turned public, or the other way: only what the user may see
        $exercises = Exercise::visibleTo($user)
            ->whereKey($current->pluck('exercise_id')->unique()->values())
            ->with(Exercise::CARD_RELATIONS)
            ->get()
            ->keyBy('id');

        $byExercise = $current->filter(fn (object $row) => $exercises->has($row->exercise_id))
            ->groupBy('exercise_id')
            ->sortByDesc(fn (Collection $rows) => $rows->max('started_at'))
            ->map(fn (Collection $rows, int $id) => [
                'exercise' => new ExerciseResource($exercises[$id]),
                'records' => $rows->sortBy(fn (object $row) => array_search($row->kind, self::KIND_ORDER, true))
                    ->map(fn (object $row) => FindRecords::toArray($row))
                    ->values(),
            ])
            ->values();

        return response()->json(['data' => [
            'exercises' => $byExercise,
            'recent' => $recent->filter(fn (object $row) => $exercises->has($row->exercise_id))
                ->map(fn (object $row) => ['exercise' => new ExerciseResource($exercises[$row->exercise_id]), ...FindRecords::toArray($row)])
                ->values(),
        ]]);
    }
}
