<?php

namespace App\Actions\Workouts;

use App\Models\Exercise;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Progress's records: the user's personal records (FindRecords) by exercise,
 * the exercise with the latest record first, its records in display order;
 * and the records broken lately, the latest first. Only the exercises the
 * user may still see: someone's own exercise may have turned public, or the
 * other way.
 */
class RecordsByExercise
{
    public function __construct(private readonly FindRecords $records) {}

    /**
     * @param  int  $recent  how many records broken lately
     * @return array{exercises: list<array{exercise: Exercise, records: list<object>}>, recent: list<array{exercise: Exercise, record: object}>}
     */
    public function for(User $user, int $recent): array
    {
        $current = collect($this->records->current($user));
        $latest = collect($this->records->recent($user, $recent));
        $exercises = Exercise::visibleTo($user)
            ->whereKey($current->pluck('exercise_id')->unique()->values())
            ->with(Exercise::CARD_RELATIONS)
            ->get()
            ->keyBy('id');

        return [
            'exercises' => $current->filter(fn (object $row) => $exercises->has($row->exercise_id))
                ->groupBy('exercise_id')
                ->sortByDesc(fn (Collection $rows) => $rows->max('started_at'))
                ->map(fn (Collection $rows, int $id) => [
                    'exercise' => $exercises[$id],
                    'records' => $rows->sortBy(fn (object $row) => $row->kind->rank())->values()->all(),
                ])
                ->values()
                ->all(),
            'recent' => $latest->filter(fn (object $row) => $exercises->has($row->exercise_id))
                ->map(fn (object $row) => ['exercise' => $exercises[$row->exercise_id], 'record' => $row])
                ->values()
                ->all(),
        ];
    }
}
