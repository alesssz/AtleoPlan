<?php

namespace App\Models;

use Database\Factories\PlanFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

/**
 * A workout plan, the top of plan → days → items → sets. A whole plan loads
 * with `Plan::with('days.items.sets')`, one query per level.
 *
 * The id may come from the device, which is why `id` is fillable: HasUuids
 * generates a UUIDv7 only when it is empty. StorePlanRequest refuses an id that
 * belongs to someone else's plan.
 *
 * user_id, version, archived_at and duration_notice_dismissed_at are set by
 * the code (`$user->plans()->make()`, SavePlan, PlanController), never
 * mass-assigned.
 *
 * **A duration is optional, never a constraint**: `duration_weeks` and
 * `starts_on` say how long the plan is meant to be followed, from which day of
 * the user's calendar. The app works out the weeks and the end in the
 * device's own day; Home says when the plan is nearing its end.
 */
#[Fillable(['id', 'name', 'goal', 'notes', 'duration_weeks', 'starts_on'])]
class Plan extends Model
{
    /** The longest duration, a year. */
    public const MAX_DURATION_WEEKS = 52;

    /** @use HasFactory<PlanFactory> */
    use HasFactory, HasUuids;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'version' => 'integer',
            'archived_at' => 'datetime',
            'duration_weeks' => 'integer',
            'starts_on' => 'date',
            'duration_notice_dismissed_at' => 'datetime',
        ];
    }

    /**
     * The table's default, which a new model does not read back.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'version' => 1,
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Sorted in the relation, so that no read forgets it.
     *
     * @return HasMany<PlanDay, $this>
     */
    public function days(): HasMany
    {
        return $this->hasMany(PlanDay::class)->orderBy('position');
    }

    /**
     * Every item of every day, in one query: SavePlan uses it to find the
     * items a save may keep, move or delete.
     *
     * @return HasManyThrough<PlanItem, PlanDay, $this>
     */
    public function items(): HasManyThrough
    {
        return $this->hasManyThrough(PlanItem::class, PlanDay::class);
    }

    /**
     * @return HasMany<WorkoutSession, $this>
     */
    public function workoutSessions(): HasMany
    {
        return $this->hasMany(WorkoutSession::class);
    }

    /**
     * The day of the last finished workout of this plan; deleted workouts do
     * not count.
     */
    public function lastDoneDayId(): ?string
    {
        return $this->workoutSessions()->finished()->latest('started_at')->value('plan_day_id');
    }

    /**
     * The suggested day: the one after the last day done (dayAfter()). Home
     * still offers every day.
     */
    public function suggestedDay(): ?PlanDay
    {
        return $this->dayAfter($this->lastDoneDayId());
    }

    /**
     * The day after one, wrapping to the first. The first day when none is
     * given, or it has been deleted; null for a plan with no days. Reads the
     * days already loaded, as Home's are.
     */
    public function dayAfter(?string $dayId): ?PlanDay
    {
        $days = $this->days->values();
        $index = $days->search(fn (PlanDay $day) => $day->id === $dayId);

        return $index === false ? $days->first() : ($days[$index + 1] ?? $days->first());
    }

    public function isOwnedBy(?User $user): bool
    {
        return $user !== null && $this->user_id === $user->id;
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    /**
     * A new start or duration, and the plan saved with whatever else changed
     * on it. A new end, so a notice dismissed for the old one may come back;
     * both are editor's fields, hence the new version.
     *
     * @param  array{starts_on?: string|null, duration_weeks?: int|null}  $schedule
     */
    public function reschedule(array $schedule): void
    {
        $this->fill($schedule);
        if ($this->isDirty(['duration_weeks', 'starts_on'])) {
            $this->duration_notice_dismissed_at = null;
        }
        $this->version++;
        $this->save();
    }

    /**
     * The plan list shows either the archived plans or the others.
     *
     * @param  Builder<Plan>  $query
     */
    #[Scope]
    protected function archived(Builder $query, bool $archived = true): void
    {
        $archived ? $query->whereNotNull('archived_at') : $query->whereNull('archived_at');
    }

    /**
     * The plan list's order: the active plan first, then the most recently
     * changed. With no active plan the comparison is null for every row and
     * only the second order counts.
     *
     * @param  Builder<Plan>  $query
     * @param  string|null  $activePlanId  the user's active_plan_id
     */
    #[Scope]
    protected function activeFirst(Builder $query, ?string $activePlanId): void
    {
        $query->orderByRaw('(id = ?) desc nulls last', [$activePlanId])
            ->orderByDesc('updated_at')
            ->orderBy('id');
    }
}
