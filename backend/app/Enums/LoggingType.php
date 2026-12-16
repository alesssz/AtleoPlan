<?php

namespace App\Enums;

/**
 * What a set of an exercise records, the values of `exercises.logging_type`. It
 * decides which fields workout mode shows for each set: a bench press logs a
 * weight and reps, a plank logs a time. A check constraint in the migration
 * holds the same values.
 */
enum LoggingType: string
{
    /** A weight and a number of repetitions: most strength exercises. The weight may be empty: a set done with the body alone. */
    case WeightReps = 'weight_reps';

    /** Repetitions with the body's own weight: push-ups, pull-ups; maybe an added weight (a belt with a plate), stored in weight_kg. */
    case Reps = 'reps';

    /** A duration: plank, wall sit; maybe a weight held (a plate pinched, a weighted plank). */
    case Time = 'time';

    /** A distance: rowing, running; maybe a weight carried or dragged (a farmer's walk, a sled). */
    case Distance = 'distance';

    /**
     * The set's fields this type must fill.
     *
     * @return list<string>
     */
    public function requiredFields(): array
    {
        return match ($this) {
            self::WeightReps, self::Reps => ['reps'],
            self::Time => ['duration_seconds'],
            self::Distance => ['distance_meters'],
        };
    }

    /**
     * The set's fields this type may fill or leave empty; any other field
     * must be empty. The weight is one, on every type: on weight_reps, empty
     * for a set done with the body alone (lunges without dumbbells); on reps,
     * the added weight of a weighted pull-up or dip; on time, what is held (a
     * plate pinched, a weighted plank); on distance, what is carried or
     * dragged (a farmer's walk, a sled). The seconds are another, on the
     * types counted in reps: the time taken by a set done as fast as
     * possible, "50 push-ups in 1:12" (a plan item with `for_time`).
     *
     * @return list<string>
     */
    public function optionalFields(): array
    {
        return $this->countsReps() ? ['weight_kg', 'duration_seconds'] : ['weight_kg'];
    }

    /**
     * Whether a set is counted in reps: the only types a set may be done for
     * time, which then has seconds too.
     */
    public function countsReps(): bool
    {
        return $this === self::WeightReps || $this === self::Reps;
    }

    /**
     * @return list<self>
     */
    public static function countedInReps(): array
    {
        return array_values(array_filter(self::cases(), fn (self $type) => $type->countsReps()));
    }
}
