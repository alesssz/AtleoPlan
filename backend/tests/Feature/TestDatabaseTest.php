<?php

/**
 * Tests must never run on the development database. compose.yaml gives the
 * containers its settings, and phpunit.xml overrides them with <server>
 * entries; if that override is ever lost, this fails.
 *
 * No database trait here: in a parallel run Laravel moves only the tests that
 * have one to a copy per process (atleoplan_test_test_N), so this one checks
 * the name every copy is made from.
 */

use Illuminate\Support\Facades\DB;

it('runs on the Postgres test database', function () {
    $connection = DB::connection();

    expect($connection->getDriverName())->toBe('pgsql')
        ->and($connection->getDatabaseName())->toBe('atleoplan_test');
});
