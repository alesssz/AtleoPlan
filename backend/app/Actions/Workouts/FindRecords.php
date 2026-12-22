<?php

namespace App\Actions\Workouts;

use App\Enums\LoggingType;
use App\Enums\RecordKind;
use App\Enums\SetType;
use App\Models\User;
use App\Models\WorkoutSession;
use App\Support\DbMoment;
use Illuminate\Support\Facades\DB;

/**
 * A user's personal records (D2.8), worked out by Postgres over the whole
 * history and never stored (D3.8): sending years of sets to the phone would
 * cost too much. Only working sets of finished workouts not deleted count, and
 * only exercises not deleted since.
 *
 * Each set gets a value for every kind of record its exercise has:
 *
 * | Logging type            | Kinds                                         |
 * |-------------------------|-----------------------------------------------|
 * | weight × reps           | heaviest (kg); e1rm, Epley's weight × (1 + reps / 30) |
 * | reps                    | most_reps; heaviest, the weight added         |
 * | time                    | longest (s); heaviest, the weight held        |
 * | distance                | longest (m); heaviest, the weight carried     |
 * | reps done for time      | fastest: the most reps, then the fewest seconds, as reps × 1,000,000 − seconds |
 *
 * Reps done for time (a set with seconds on an exercise counted in reps) are
 * kept apart, as last time keeps them: their weight and reps say nothing
 * against plain sets. The same rules as compare.ts's, which the phone uses
 * for last time: a change here is a change there.
 *
 * A record is broken when a set beats the best of the workouts before its
 * own: the first workout with an exercise sets its records without breaking
 * any, and a second set heavier than the first, in that workout, breaks
 * nothing either. Workout mode's badge follows the same rule (live-records.ts).
 */
class FindRecords
{
    /**
     * Every set's value for each kind, with the best value of the workouts
     * before its own (`before`): null in the first one. `{exercises}` narrows
     * it to some exercises; `{LoggingType::Reps}` and the like are the enums'
     * values, `{countedInReps}` LoggingType::countedInReps() (sql()).
     */
    private const SCORED = <<<'SQL'
        with working as (
            select logged_sets.id as set_id, logged_sets.weight_kg, logged_sets.reps, logged_sets.duration_seconds,
                logged_sets.distance_meters, session_exercises.exercise_id, workout_sessions.id as session_id,
                workout_sessions.started_at, exercises.logging_type,
                row_number() over (order by workout_sessions.started_at, workout_sessions.id, session_exercises.position, logged_sets.position) as seq,
                dense_rank() over (order by workout_sessions.started_at, workout_sessions.id) as workout_seq
            from logged_sets
            join session_exercises on session_exercises.id = logged_sets.session_exercise_id
            join workout_sessions on workout_sessions.id = session_exercises.workout_session_id
            join exercises on exercises.id = session_exercises.exercise_id
            where workout_sessions.user_id = :user
                {exercises}
                and workout_sessions.deleted_at is null
                and workout_sessions.finished_at is not null
                and exercises.deleted_at is null
                and logged_sets.set_type <> '{SetType::WarmUp}'
        ),
        plain as (
            select * from working
            where not (logging_type in {countedInReps} and duration_seconds is not null)
        ),
        scored as (
            select plain.*, '{RecordKind::Heaviest}' as kind, weight_kg::numeric as value from plain where weight_kg > 0
            union all
            select plain.*, '{RecordKind::E1rm}', weight_kg * (1 + reps / 30.0) from plain
            where logging_type = '{LoggingType::WeightReps}' and weight_kg > 0 and reps > 0
            union all
            select plain.*, '{RecordKind::MostReps}', reps from plain where logging_type = '{LoggingType::Reps}' and reps > 0
            union all
            select plain.*, '{RecordKind::Longest}', duration_seconds from plain where logging_type = '{LoggingType::Time}' and duration_seconds > 0
            union all
            select plain.*, '{RecordKind::Longest}', distance_meters from plain where logging_type = '{LoggingType::Distance}' and distance_meters > 0
            union all
            select working.*, '{RecordKind::Fastest}', reps * 1000000 - duration_seconds from working
            where logging_type in {countedInReps} and duration_seconds is not null and reps > 0
        ),
        ranked as (
            select scored.*, max(value) over (
                partition by exercise_id, kind order by workout_seq range between unbounded preceding and 1 preceding
            ) as before
            from scored
        )
        SQL;

    /**
     * Of each exercise and kind, the best set and the first time it was
     * reached, after SCORED: current() and brokenIn(), which narrows the sets
     * with `{where}`.
     */
    private const BEST = <<<'SQL'
            select distinct on (exercise_id, kind) exercise_id, kind, set_id, weight_kg, reps, duration_seconds, distance_meters, session_id, started_at
            from ranked
            {where}
            order by exercise_id, kind, value desc, seq
        SQL;

    /** The broken records' query, after SCORED: see recent(). */
    private const RECENT = <<<'SQL'
            select * from (
                select distinct on (exercise_id, kind, session_id) exercise_id, kind, set_id, weight_kg, reps, duration_seconds,
                    distance_meters, session_id, started_at, seq
                from ranked
                where before is not null and value > before
                order by exercise_id, kind, session_id, value desc, seq
            ) broken
            order by started_at desc, seq desc, array_position({kindOrder}, kind)
            limit :limit
        SQL;

    /**
     * Each exercise's best of each kind, the first time it was reached.
     *
     * @param  list<int>|null  $exerciseIds  only these exercises; null for every one
     * @return list<object{exercise_id: int, kind: RecordKind, set_id: string, weight_kg: string|null, reps: int|null, duration_seconds: int|null, distance_meters: int|null, session_id: string, started_at: string}>
     */
    public function current(User $user, ?array $exerciseIds = null): array
    {
        if ($exerciseIds === []) {
            return [];
        }

        return $this->rows(self::sql(self::SCORED.self::BEST, $exerciseIds, ['{where}' => '']), ['user' => $user->id]);
    }

    /**
     * The records broken lately, the latest first: of each kind, the best set
     * of a workout that beat every one before it. One set breaking two comes
     * with its main measure first, the weight after.
     *
     * @return list<object{exercise_id: int, kind: RecordKind, set_id: string, weight_kg: string|null, reps: int|null, duration_seconds: int|null, distance_meters: int|null, session_id: string, started_at: string}>
     */
    public function recent(User $user, int $limit): array
    {
        return $this->rows(self::sql(self::SCORED.self::RECENT), ['user' => $user->id, 'limit' => $limit]);
    }

    /**
     * The records a workout broke: of each exercise and kind, its best set
     * if it beat the workouts before it. History shows them under the
     * workout, as the summary did.
     *
     * @param  list<int>  $exerciseIds  the workout's exercises, which its page has read already
     * @return list<object{exercise_id: int, kind: RecordKind, set_id: string, weight_kg: string|null, reps: int|null, duration_seconds: int|null, distance_meters: int|null, session_id: string, started_at: string}>
     */
    public function brokenIn(WorkoutSession $session, array $exerciseIds): array
    {
        if ($exerciseIds === []) {
            return [];
        }

        return $this->rows(
            self::sql(self::SCORED.self::BEST, $exerciseIds, ['{where}' => 'where session_id = :session and before is not null and value > before']),
            ['user' => $session->user_id, 'session' => $session->id],
        );
    }

    /**
     * A record as the API sends it: its kind, its set's values (the phone
     * writes them in the user's unit) and its workout.
     *
     * @param  object{kind: RecordKind, weight_kg: string|null, reps: int|null, duration_seconds: int|null, distance_meters: int|null, session_id: string, started_at: string}  $row
     * @return array<string, mixed>
     */
    public static function toArray(object $row): array
    {
        return [
            'kind' => $row->kind->value,
            'set' => [
                'weight_kg' => $row->weight_kg,
                'reps' => $row->reps,
                'duration_seconds' => $row->duration_seconds,
                'distance_meters' => $row->distance_meters,
            ],
            'session' => [
                'id' => $row->session_id,
                'started_at' => DbMoment::toJson($row->started_at),
            ],
        ];
    }

    /**
     * The query's rows, each kind read as RecordKind: a kind the SQL wrote
     * and the enum lacks fails here, not on the phone.
     *
     * @param  array<string, mixed>  $bindings
     * @return list<object>
     */
    private function rows(string $sql, array $bindings): array
    {
        return array_map(function (object $row) {
            $row->kind = RecordKind::from($row->kind);

            return $row;
        }, DB::select($sql, $bindings));
    }

    /**
     * The query with the enums' values written in, for every exercise or
     * some. The ids are integers, written into the query too: a list cannot
     * be one bound value. A placeholder left unknown stays as it is, and
     * Postgres refuses the query.
     *
     * @param  list<int>|null  $exerciseIds
     * @param  array<string, string>  $more  other placeholders, and their text
     */
    private static function sql(string $sql, ?array $exerciseIds = null, array $more = []): string
    {
        $values = [];
        foreach ([LoggingType::class, RecordKind::class, SetType::class] as $enum) {
            foreach ($enum::cases() as $case) {
                $values['{'.class_basename($enum).'::'.$case->name.'}'] = $case->value;
            }
        }
        $quoted = fn (array $cases) => implode(', ', array_map(fn (\BackedEnum $case) => "'{$case->value}'", $cases));

        return strtr($sql, [
            ...$values,
            '{countedInReps}' => '('.$quoted(LoggingType::countedInReps()).')',
            '{kindOrder}' => 'array['.$quoted(RecordKind::cases()).']',
            '{exercises}' => $exerciseIds === null ? '' : 'and session_exercises.exercise_id in ('.implode(', ', array_map('intval', $exerciseIds)).')',
            ...$more,
        ]);
    }
}
