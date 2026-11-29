<?php

/**
 * A plan's optional duration: saved with the plan, started by its first
 * workout, extended or dismissed from Home's notice, started again when taken
 * up after its end, carried by the plan file without its start.
 */

use App\Models\Plan;
use App\Models\PlanDay;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

/**
 * A plan with no days, as the editor sends it, with the given fields.
 *
 * @param  array<string, mixed>  $fields
 * @return array<string, mixed>
 */
function planBody(array $fields = []): array
{
    return ['id' => (string) Str::uuid7(), 'name' => 'Push Pull Legs', 'days' => [], ...$fields];
}

describe('saving', function () {
    it('keeps the duration and the start, both optional', function () {
        $user = User::factory()->create();
        $body = planBody(['duration_weeks' => 8, 'starts_on' => '2026-12-01']);

        $this->actingAs($user)->postJson('/api/plans', $body)
            ->assertCreated()
            ->assertJsonPath('data.duration_weeks', 8)
            ->assertJsonPath('data.starts_on', '2026-12-01')
            ->assertJsonPath('data.duration_notice_dismissed', false);

        // Left out, as any field of the whole plan: emptied
        $this->actingAs($user)->putJson("/api/plans/{$body['id']}", planBody(['id' => $body['id'], 'version' => 1]))
            ->assertOk()
            ->assertJsonPath('data.duration_weeks', null)
            ->assertJsonPath('data.starts_on', null);
    });

    it('refuses a duration out of 1 to 52 weeks, or a start that is not a day', function (array $fields, string $field) {
        $this->actingAs(User::factory()->create())->postJson('/api/plans', planBody($fields))
            ->assertUnprocessable()
            ->assertJsonValidationErrors($field);
    })->with([
        'no weeks' => [['duration_weeks' => 0], 'duration_weeks'],
        'over a year' => [['duration_weeks' => 53], 'duration_weeks'],
        'a moment' => [['starts_on' => '2026-12-01T10:00:00Z'], 'starts_on'],
        'no such day' => [['starts_on' => '2026-02-30'], 'starts_on'],
    ]);

    it('brings the notice back when the duration or the start changes, not otherwise', function () {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->create(['duration_weeks' => 4, 'starts_on' => '2026-11-01', 'duration_notice_dismissed_at' => now()]);

        $this->actingAs($user)->putJson("/api/plans/{$plan->id}", ['version' => 1, 'name' => 'Renamed', 'duration_weeks' => 4, 'starts_on' => '2026-11-01', 'days' => []])
            ->assertJsonPath('data.duration_notice_dismissed', true);
        $this->actingAs($user)->putJson("/api/plans/{$plan->id}", ['version' => 2, 'name' => 'Renamed', 'duration_weeks' => 6, 'starts_on' => '2026-11-01', 'days' => []])
            ->assertJsonPath('data.duration_notice_dismissed', false);
    });
});

describe('the first workout', function () {
    it('starts a plan with a duration, on the day of the phone\'s calendar', function () {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->has(PlanDay::factory(), 'days')->create(['duration_weeks' => 8]);
        // 00:30 in Rome on the 10th is still the 9th in UTC
        $body = ['plan_id' => $plan->id, 'started_at' => '2026-11-10T00:30:00+01:00', 'exercises' => []];

        $this->actingAs($user)->putJson('/api/sessions/'.Str::uuid7(), $body)->assertCreated();
        $this->actingAs($user)->putJson('/api/sessions/'.Str::uuid7(), [...$body, 'started_at' => '2026-11-12T18:00:00+01:00'])->assertCreated();

        $plan->refresh();
        // The first only, and a new version for an editor open elsewhere
        expect($plan->starts_on->toDateString())->toBe('2026-11-10')
            ->and($plan->version)->toBe(2);
    });

    it('leaves alone a plan with no duration, or one already started', function () {
        $user = User::factory()->create();
        $plain = Plan::factory()->for($user)->create();
        $started = Plan::factory()->for($user)->create(['duration_weeks' => 8, 'starts_on' => '2026-11-01']);

        foreach ([$plain, $started] as $plan) {
            $this->actingAs($user)->putJson('/api/sessions/'.Str::uuid7(), ['plan_id' => $plan->id, 'started_at' => '2026-11-20T18:00:00+01:00', 'exercises' => []])->assertCreated();
        }

        expect($plain->fresh()->starts_on)->toBeNull()
            ->and($started->fresh()->starts_on->toDateString())->toBe('2026-11-01')
            ->and($started->fresh()->version)->toBe(1);
    });
});

describe('the notice', function () {
    it('extends the plan by weeks, bringing the notice back for the new end', function () {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->create(['duration_weeks' => 4, 'starts_on' => '2026-11-01', 'duration_notice_dismissed_at' => now()]);

        $this->actingAs($user)->postJson("/api/plans/{$plan->id}/extend", ['weeks' => 2])
            ->assertOk()
            ->assertJsonPath('data.duration_weeks', 6)
            ->assertJsonPath('data.starts_on', '2026-11-01')
            ->assertJsonPath('data.duration_notice_dismissed', false)
            ->assertJsonPath('data.version', 2);
    });

    it('refuses to extend past a year, or with no weeks', function (int $weeks) {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->create(['duration_weeks' => 50]);

        $this->actingAs($user)->postJson("/api/plans/{$plan->id}/extend", ['weeks' => $weeks])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('weeks');
        expect($plan->fresh()->duration_weeks)->toBe(50);
    })->with([3, 0]);

    it('remembers that the notice was dismissed', function () {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->create(['duration_weeks' => 4, 'starts_on' => '2026-11-01']);

        $this->actingAs($user)->postJson("/api/plans/{$plan->id}/dismiss-ending")
            ->assertOk()
            ->assertJsonPath('data.duration_notice_dismissed', true);
        $this->actingAs($user)->getJson('/api/home')->assertJsonPath('data.active_plan', null);
        $user->activePlan()->associate($plan)->save();
        $this->actingAs($user)->getJson('/api/home')->assertJsonPath('data.active_plan.duration_notice_dismissed', true);
    });

    it('refuses both on someone else\'s plan', function () {
        $theirs = Plan::factory()->create(['duration_weeks' => 4]);
        $me = User::factory()->create();

        $this->actingAs($me)->postJson("/api/plans/{$theirs->id}/extend", ['weeks' => 1])->assertForbidden();
        $this->actingAs($me)->postJson("/api/plans/{$theirs->id}/dismiss-ending")->assertForbidden();
        expect($theirs->fresh())->duration_weeks->toBe(4)->duration_notice_dismissed_at->toBeNull();
    });
});

describe('taken up again', function () {
    it('starts again on the day sent when set active, or keeps its dates', function () {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->create(['duration_weeks' => 4, 'starts_on' => '2026-09-01', 'duration_notice_dismissed_at' => now()]);

        $this->actingAs($user)->postJson("/api/plans/{$plan->id}/activate")
            ->assertOk()
            ->assertJsonPath('data.starts_on', '2026-09-01');
        $this->actingAs($user)->postJson("/api/plans/{$plan->id}/activate", ['starts_on' => '2026-11-27'])
            ->assertOk()
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.starts_on', '2026-11-27')
            ->assertJsonPath('data.duration_notice_dismissed', false)
            ->assertJsonPath('data.version', 2);
    });

    it('refuses a start that is not a day', function () {
        $user = User::factory()->create();
        $plan = Plan::factory()->for($user)->create();

        $this->actingAs($user)->postJson("/api/plans/{$plan->id}/activate", ['starts_on' => 'today'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('starts_on');
        expect($user->fresh()->active_plan_id)->toBeNull();
    });
});

it('carries the duration in the plan file, not the start', function () {
    $user = User::factory()->create();
    $plan = Plan::factory()->for($user)->create(['duration_weeks' => 8, 'starts_on' => '2026-11-01']);

    $file = $this->actingAs($user)->getJson("/api/plans/{$plan->id}/export")
        ->assertJsonPath('plan.duration_weeks', 8)
        ->assertJsonMissingPath('plan.starts_on')
        ->json();

    $this->actingAs(User::factory()->create())->postJson('/api/plans/import', $file)
        ->assertCreated()
        ->assertJsonPath('data.duration_weeks', 8)
        ->assertJsonPath('data.starts_on', null);
});
