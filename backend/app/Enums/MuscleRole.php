<?php

namespace App\Enums;

/**
 * How an exercise works a muscle, the values of `exercise_muscle.role`. The
 * bench press, for example, works the chest as its primary muscle and the
 * triceps and shoulders as secondary.
 */
enum MuscleRole: string
{
    /** A main target of the exercise; an exercise may have several. */
    case Primary = 'primary';

    /** A muscle that helps. */
    case Secondary = 'secondary';

    /**
     * Two lists as the pivot rows sync() takes. A muscle in both stays
     * primary: secondary first, primary written over it.
     *
     * @param  iterable<int|string>  $primary  muscle ids
     * @param  iterable<int|string>  $secondary  muscle ids
     * @return array<int, array{role: MuscleRole}> by muscle id
     */
    public static function pivotRows(iterable $primary, iterable $secondary): array
    {
        $rows = [];
        foreach ($secondary as $id) {
            $rows[(int) $id] = ['role' => self::Secondary];
        }
        foreach ($primary as $id) {
            $rows[(int) $id] = ['role' => self::Primary];
        }

        return $rows;
    }
}
