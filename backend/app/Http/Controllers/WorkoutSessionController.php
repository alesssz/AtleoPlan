<?php

namespace App\Http\Controllers;

use App\Actions\Workouts\FindLastSets;
use App\Actions\Workouts\FindRecords;
use App\Actions\Workouts\SaveWorkoutSession;
use App\Enums\RecordKind;
use App\Http\Requests\LastSetsRequest;
use App\Http\Requests\ListSessionsRequest;
use App\Http\Requests\SaveSessionRequest;
use App\Http\Requests\SessionCalendarRequest;
use App\Http\Resources\LoggedSetResource;
use App\Http\Resources\WorkoutSessionResource;
use App\Models\Exercise;
use App\Models\WorkoutSession;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * The workouts' API.
 *
 * Not an apiResource: saving is a PUT to the session's own UUID, which
 * creates it when new, so there is no POST and no route model binding on
 * save (there may be no row yet).
 */
class WorkoutSessionController extends Controller
{
    /**
     * A whole session, one query per relation.
     *
     * @return list<string>
     */
    private static function tree(): array
    {
        return ['sessionExercises.sets', ...Exercise::cardRelationsUnder('sessionExercises.exercise')];
    }

    /**
     * GET /api/sessions: newest first, with totals; `?status=open` or
     * `finished`; `from` and `to`, either or both, for those started in a span.
     */
    public function index(ListSessionsRequest $request): AnonymousResourceCollection
    {
        [$from, $to] = $request->span();
        $sessions = $request->user()->workoutSessions()
            ->withTotals()
            ->when($request->query('status'), fn ($query, string $status) => $query->finished($status === 'finished'))
            ->when($from, fn ($query, CarbonImmutable $from) => $query->where('started_at', '>=', $from))
            ->when($to, fn ($query, CarbonImmutable $to) => $query->where('started_at', '<', $to))
            ->latest('started_at')
            ->paginate($request->perPage())
            ->withQueryString();

        return WorkoutSessionResource::collection($sessions);
    }

    /**
     * GET /api/sessions/{session}: a whole workout with its totals; in
     * `meta.last_sets` the previous time each exercise was done, in any plan,
     * for history's comparison (FindLastSets); in `meta.records` the
     * personal records it broke (FindRecords::brokenIn()):
     *
     *     { "data": { …the session… },
     *       "meta": { "last_sets": [ { "exercise_id": 12, "session_id": "0192…", "started_at": "…", "sets": [ … ] } ],
     *                 "records": [ { "exercise_id": 12, "kind": "e1rm", "set": { … }, "session": { … } } ] } }
     */
    public function show(WorkoutSession $session, FindLastSets $lastSets, FindRecords $records): WorkoutSessionResource
    {
        Gate::authorize('view', $session);

        // Read again: only a query can add the totals
        $withTotals = WorkoutSession::query()->withTotals()->findOrFail($session->id)->load(self::tree());
        $exerciseIds = $withTotals->sessionExercises->pluck('exercise_id')->unique()->values()->all();

        return (new WorkoutSessionResource($withTotals))
            ->additional(['meta' => [
                'last_sets' => array_map($this->lastTime(...), $lastSets->for($session->user, $exerciseIds, $withTotals)),
                'records' => array_map(fn (object $row) => ['exercise_id' => $row->exercise_id, ...FindRecords::toArray($row)], $records->brokenIn($withTotals)),
            ]]);
    }

    /**
     * PUT /api/sessions/{session}: saves a whole workout (SaveWorkoutSession):
     * 201 when new, 200 when saved again, 410 when deleted elsewhere
     * meanwhile. The phone's queue reads 410 as "done, do not retry".
     */
    public function save(SaveSessionRequest $request, string $session, SaveWorkoutSession $save): WorkoutSessionResource|JsonResponse
    {
        $saved = $save->save($request->user(), $session, $request->validated());

        if ($saved === null) {
            return response()->json(['message' => 'This workout was deleted.'], 410);
        }

        return new WorkoutSessionResource($saved->load(self::tree()));
    }

    /**
     * Soft delete: the row stays as a marker, so a late send does not bring the
     * workout back.
     */
    public function destroy(WorkoutSession $session): Response
    {
        Gate::authorize('delete', $session);

        $session->delete();

        return response()->noContent();
    }

    /**
     * GET /api/sessions/calendar?from=…&to=…: the finished workouts started in
     * the span, oldest first, with only what Home's calendar and Progress's
     * Overview show; the plan's day, null when deleted, for the active plan's
     * days. No pages: the span is at most a year, so the days trained of a
     * year view come in one answer rather than four pages of whole workouts.
     *
     *     { "data": [ { "id": "0192…", "started_at": "…", "duration_seconds": 3540, "plan_day_id": "0192…" } ] }
     */
    public function calendar(SessionCalendarRequest $request): JsonResponse
    {
        [$from, $to] = $request->span();
        $sessions = $request->user()->workoutSessions()
            ->finished()
            ->where('started_at', '>=', $from)
            ->where('started_at', '<', $to)
            ->oldest('started_at')
            ->get(['id', 'started_at', 'duration_seconds', 'plan_day_id']);

        return response()->json(['data' => $sessions->map(fn (WorkoutSession $session) => [
            'id' => $session->id,
            'started_at' => $session->started_at,
            'duration_seconds' => $session->duration_seconds,
            'plan_day_id' => $session->plan_day_id,
        ])]);
    }

    /**
     * GET /api/sessions/last-sets?exercises=12,40: workout mode's "Last"
     * column (FindLastSets), each entry with `bests`, the records a set of
     * that kind must beat for workout mode's "New record" badge
     * (FindRecords): the timed entry of an exercise counted in reps has its
     * fastest, the other entries the other kinds. Read at Start with last
     * time, and kept with it for a workout with no network.
     */
    public function lastSets(LastSetsRequest $request, FindLastSets $lastSets, FindRecords $records): JsonResponse
    {
        $ids = $request->exerciseIds();
        $bests = collect($records->current($request->user(), $ids))->groupBy('exercise_id');

        $entries = array_map(function (array $entry) use ($bests) {
            $forTime = $entry['timed'] && $entry['logging_type']->countsReps();

            return [...$this->lastTime($entry), 'bests' => $bests->get($entry['exercise_id'], collect())
                ->filter(fn (object $row) => ($row->kind === RecordKind::Fastest) === $forTime)
                ->map(fn (object $row) => FindRecords::toArray($row))
                ->values()];
        }, $lastSets->for($request->user(), $ids));

        return response()->json(['data' => $entries]);
    }

    /**
     * An entry of FindLastSets as the API sends it: its sets written out, its
     * kind left to the sets themselves.
     *
     * @param  array<string, mixed>  $entry
     * @return array<string, mixed>
     */
    private function lastTime(array $entry): array
    {
        return [
            'exercise_id' => $entry['exercise_id'],
            'session_id' => $entry['session_id'],
            'started_at' => $entry['started_at'],
            'sets' => LoggedSetResource::collection($entry['sets']),
        ];
    }
}
