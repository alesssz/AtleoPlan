<?php

namespace App\Http\Controllers;

use App\Actions\Workouts\ExerciseHistory;
use App\Actions\Workouts\FindRecords;
use App\Actions\Workouts\MuscleSetCounts;
use App\Actions\Workouts\RecordsByExercise;
use App\Http\Requests\ExerciseSetsRequest;
use App\Http\Requests\MuscleSetsRequest;
use App\Http\Resources\ExerciseResource;
use App\Http\Resources\LoggedSetResource;
use App\Http\Resources\MuscleResource;
use App\Models\Exercise;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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
     * GET /api/progress/muscle-sets: the working sets per muscle group in a
     * span, most first (MuscleSetCounts).
     *
     *     { "data": [ { "muscle": { "id": 3, "slug": "chest", "name": "Petto" }, "sets": 12 } ] }
     */
    public function muscleSets(MuscleSetsRequest $request, MuscleSetCounts $counts): JsonResponse
    {
        [$from, $to] = $request->span();

        return response()->json(['data' => array_map(fn (array $entry) => [
            'muscle' => new MuscleResource($entry['muscle']),
            'sets' => $entry['sets'],
        ], $counts->for($request->user(), $from, $to))]);
    }

    /**
     * GET /api/progress/exercises: Progress's Exercises tab, the exercises
     * done, the latest first, each with when it was last done, in how many
     * workouts, and its latest workouts as exerciseSets() gives them, from
     * which the phone says how the last went (ExerciseHistory).
     *
     *     { "data": [ { "exercise": { …ExerciseResource }, "last_done_at": "…", "workouts": 12, "recent": [ { "session": { … }, "sets": [ … ] } ] } ] }
     */
    public function exercises(Request $request, ExerciseHistory $history): JsonResponse
    {
        return response()->json(['data' => array_map(fn (array $entry) => [
            ...$entry,
            'exercise' => new ExerciseResource($entry['exercise']),
            'recent' => array_map($this->workout(...), $entry['recent']),
        ], $history->doneExercises($request->user(), self::RECENT_WORKOUTS))]);
    }

    /**
     * GET /api/exercises/{exercise}/sets: an exercise's progress, its sets in
     * each finished workout since `from` (every one without), the latest
     * first (ExerciseHistory).
     *
     *     { "data": [ { "session": { "id": "…", "started_at": "…", "plan_name": "…", "day_name": "…" }, "sets": [ … ] } ] }
     */
    public function exerciseSets(ExerciseSetsRequest $request, Exercise $exercise, ExerciseHistory $history): JsonResponse
    {
        Gate::authorize('view', $exercise);

        return response()->json(['data' => array_map(
            $this->workout(...),
            $history->since($request->user(), $exercise, $request->from()),
        )]);
    }

    /**
     * GET /api/progress/records: the user's personal records by exercise,
     * and the records broken lately (RecordsByExercise). A set comes with its
     * values, for the phone to write it in the user's unit; Epley's estimate
     * it works out again, as compare.ts does.
     *
     *     { "data": {
     *         "exercises": [ { "exercise": { …ExerciseResource }, "records": [ { "kind": "e1rm", "set": { … }, "session": { "id": "…", "started_at": "…" } } ] } ],
     *         "recent": [ { "exercise": { … }, "kind": "heaviest", "set": { … }, "session": { … } } ]
     *     } }
     */
    public function records(Request $request, RecordsByExercise $records): JsonResponse
    {
        $found = $records->for($request->user(), self::RECENT_RECORDS);

        return response()->json(['data' => [
            'exercises' => array_map(fn (array $entry) => [
                'exercise' => new ExerciseResource($entry['exercise']),
                'records' => array_map(FindRecords::toArray(...), $entry['records']),
            ], $found['exercises']),
            'recent' => array_map(fn (array $entry) => [
                'exercise' => new ExerciseResource($entry['exercise']),
                ...FindRecords::toArray($entry['record']),
            ], $found['recent']),
        ]]);
    }

    /**
     * A workout of an exercise's history, its sets as the API writes them.
     *
     * @param  array<string, mixed>  $workout  as ExerciseHistory gives it
     * @return array<string, mixed>
     */
    private function workout(array $workout): array
    {
        return [...$workout, 'sets' => LoggedSetResource::collection($workout['sets'])];
    }
}
