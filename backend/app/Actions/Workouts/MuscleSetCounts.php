<?php

namespace App\Actions\Workouts;

use App\Enums\MuscleRole;
use App\Enums\SetType;
use App\Models\Muscle;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use Carbon\CarbonInterface;
use Illuminate\Database\Query\Builder;

/**
 * The working sets per muscle group in a span, most first. A set counts for
 * every primary muscle of its exercise; secondary ones are left out, or a
 * bench press would count as much for the triceps as for the chest. Sets
 * rather than kilograms, which add up unlike exercises and count nothing done
 * with the body alone.
 */
class MuscleSetCounts
{
    /**
     * @param  CarbonInterface  $to  excluded
     * @return list<array{muscle: Muscle, sets: int}>
     */
    public function for(User $user, CarbonInterface $from, CarbonInterface $to): array
    {
        // Joined to its sets, it counts them: the sets' join leaves the
        // skipped exercises out by itself
        $counts = SessionExercise::doneBy($user->id, withSets: false)
            ->tap(fn (Builder $query) => WorkoutSession::whereStartedBetween($query, $from, $to))
            ->join('logged_sets', 'logged_sets.session_exercise_id', '=', 'session_exercises.id')
            ->join('exercise_muscle', 'exercise_muscle.exercise_id', '=', 'session_exercises.exercise_id')
            ->where('exercise_muscle.role', MuscleRole::Primary)
            ->where('logged_sets.set_type', '!=', SetType::WarmUp->value)
            ->groupBy('exercise_muscle.muscle_id')
            ->selectRaw('exercise_muscle.muscle_id, count(*) as sets')
            ->pluck('sets', 'muscle_id');

        return Muscle::query()->whereKey($counts->keys())->get()
            ->sortByDesc(fn (Muscle $muscle) => $counts[$muscle->id])
            ->map(fn (Muscle $muscle) => ['muscle' => $muscle, 'sets' => (int) $counts[$muscle->id]])
            ->values()
            ->all();
    }
}
