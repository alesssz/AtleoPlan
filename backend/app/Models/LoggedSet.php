<?php

namespace App\Models;

use App\Enums\SetType;
use Database\Factories\LoggedSetFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

/**
 * One completed set. Unticking a set deletes its row.
 *
 * Which of weight_kg, reps, duration_seconds and distance_meters are filled
 * depends on how the exercise is logged. SaveSessionRequest enforces it: the
 * rule spans two tables, which a check constraint cannot see.
 *
 * session_exercise_id is set by SaveWorkoutSession, never mass-assigned.
 */
#[Fillable(['id', 'position', 'set_type', 'weight_kg', 'reps', 'duration_seconds', 'distance_meters', 'completed_at'])]
class LoggedSet extends Model
{
    /** @use HasFactory<LoggedSetFactory> */
    use HasFactory, HasUuids;

    /**
     * The weight stays exact text, "80.000".
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'position' => 'integer',
            'set_type' => SetType::class,
            'weight_kg' => 'decimal:3',
            'reps' => 'integer',
            'duration_seconds' => 'integer',
            'distance_meters' => 'integer',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * The table's default, which a new model does not read back.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'set_type' => 'normal',
    ];

    /**
     * @return BelongsTo<SessionExercise, $this>
     */
    public function sessionExercise(): BelongsTo
    {
        return $this->belongsTo(SessionExercise::class);
    }

    /**
     * The sets of the exercises found by a history query (SessionExercise::doneBy()),
     * in one query, each exercise's in order.
     *
     * @param  iterable<string>  $sessionExerciseIds
     * @return Collection<string, Collection<int, self>> by session exercise id
     */
    public static function groupedBySessionExercise(iterable $sessionExerciseIds): Collection
    {
        return self::query()
            ->whereIn('session_exercise_id', collect($sessionExerciseIds)->all())
            ->orderBy('position')
            ->get()
            ->groupBy('session_exercise_id')
            ->toBase();
    }
}
