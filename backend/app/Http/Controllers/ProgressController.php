<?php

namespace App\Http\Controllers;

use App\Enums\MuscleRole;
use App\Enums\SetType;
use App\Http\Requests\MuscleSetsRequest;
use App\Http\Resources\MuscleResource;
use App\Models\Muscle;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Progress's numbers that the phone cannot work out from what it already
 * has. Only the user's own workouts are read, so no policy is involved.
 */
class ProgressController extends Controller
{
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

        $counts = DB::table('logged_sets')
            ->join('session_exercises', 'session_exercises.id', '=', 'logged_sets.session_exercise_id')
            ->join('workout_sessions', 'workout_sessions.id', '=', 'session_exercises.workout_session_id')
            ->join('exercise_muscle', 'exercise_muscle.exercise_id', '=', 'session_exercises.exercise_id')
            ->where('workout_sessions.user_id', $request->user()->id)
            ->whereNull('workout_sessions.deleted_at')
            ->whereNotNull('workout_sessions.finished_at')
            ->where('workout_sessions.started_at', '>=', $from)
            ->where('workout_sessions.started_at', '<', $to)
            ->where('exercise_muscle.role', MuscleRole::Primary)
            ->where('logged_sets.set_type', '!=', SetType::WarmUp)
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
}
