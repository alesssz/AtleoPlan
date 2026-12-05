<?php

use Illuminate\Support\Str;
use Tests\TestCase;

// RefreshDatabase stays off here: each test that touches the database opts in
// with `uses(RefreshDatabase::class)`.
pest()->extend(TestCase::class)->in('Feature');

/**
 * A UUID as a phone makes it: the client chooses the ids of plans, days,
 * items and workouts.
 */
function uuid(): string
{
    return (string) Str::uuid7();
}

/**
 * A plan as the editor sends it: no days unless given, with these fields.
 *
 * @param  array<string, mixed>  $fields
 * @return array<string, mixed>
 */
function planBody(array $fields = []): array
{
    return ['id' => uuid(), 'name' => 'Push Pull Legs', 'days' => [], ...$fields];
}
