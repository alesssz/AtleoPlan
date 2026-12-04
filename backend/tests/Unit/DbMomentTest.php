<?php

/**
 * App\Support\DbMoment: a moment read by a plain query, the database's text
 * without its zone, is UTC whatever the zone PHP runs in. No app booted.
 */

use App\Support\DbMoment;

it('reads the database\'s text as UTC, whatever PHP\'s zone', function () {
    $zone = date_default_timezone_get();
    date_default_timezone_set('Europe/Rome');

    try {
        expect(DbMoment::toJson('2026-12-04 09:15:00'))->toBe('2026-12-04T09:15:00.000000Z')
            ->and(DbMoment::toJson('2026-12-04 09:15:00.123456'))->toBe('2026-12-04T09:15:00.123456Z');
    } finally {
        date_default_timezone_set($zone);
    }
});

it('keeps null', function () {
    expect(DbMoment::toJson(null))->toBeNull();
});
