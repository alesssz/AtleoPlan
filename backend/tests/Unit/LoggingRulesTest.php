<?php

/**
 * App\Enums\LoggingType's rules for a set's fields, and RecordKind's order.
 * The phone keeps the same rules (logging-rules.ts): a change here is a
 * change there. No app booted.
 */

use App\Enums\LoggingType;
use App\Enums\RecordKind;

it('asks each type for its own measure, and lets the weight be left out', function (LoggingType $type, array $required, array $optional) {
    expect($type->requiredFields())->toBe($required)
        ->and($type->optionalFields())->toBe($optional);
})->with([
    'weight × reps' => [LoggingType::WeightReps, ['reps'], ['weight_kg', 'duration_seconds']],
    'reps' => [LoggingType::Reps, ['reps'], ['weight_kg', 'duration_seconds']],
    'time' => [LoggingType::Time, ['duration_seconds'], ['weight_kg']],
    'distance' => [LoggingType::Distance, ['distance_meters'], ['weight_kg']],
]);

it('counts weight × reps and reps in reps, the only types done for time', function () {
    expect(LoggingType::countedInReps())->toBe([LoggingType::WeightReps, LoggingType::Reps]);
});

it('shows an exercise\'s records with the one that says most first, the weight last', function () {
    expect(array_map(fn (RecordKind $kind) => $kind->rank(), RecordKind::cases()))->toBe([0, 1, 2, 3, 4])
        ->and(RecordKind::E1rm->rank())->toBeLessThan(RecordKind::Heaviest->rank());
});
