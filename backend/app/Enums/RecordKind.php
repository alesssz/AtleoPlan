<?php

namespace App\Enums;

/**
 * The kinds of personal record (D2.8), worked out by FindRecords; an exercise
 * has those of its logging type. Declared in the order an exercise's records
 * are shown: the one that says most about it first, the weight last.
 */
enum RecordKind: string
{
    /** The estimated one-rep max, Epley's weight × (1 + reps / 30): weight × reps. */
    case E1rm = 'e1rm';

    /** The most reps in a set: reps. */
    case MostReps = 'most_reps';

    /** The longest time or distance: time, distance. */
    case Longest = 'longest';

    /** The most reps, then the fewest seconds, of a set done for time: weight × reps, reps. */
    case Fastest = 'fastest';

    /** The heaviest weight lifted, added, held or carried: every type. */
    case Heaviest = 'heaviest';

    /** Its place among an exercise's records, from 0. */
    public function rank(): int
    {
        return (int) array_search($this, self::cases(), true);
    }
}
