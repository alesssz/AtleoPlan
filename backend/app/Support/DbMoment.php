<?php

namespace App\Support;

use Illuminate\Support\Carbon;

/**
 * A moment read by a plain query or a subquery, which gives the database's
 * text rather than a cast date: written without its zone, as the columns keep
 * UTC (`timestamp`, not `timestamptz`). Read as UTC whatever the app's zone.
 */
final class DbMoment
{
    /** The API's form, "2026-12-04T09:15:00.000000Z"; null stays null. */
    public static function toJson(?string $value): ?string
    {
        return $value === null ? null : Carbon::parse($value, 'UTC')->toJSON();
    }
}
