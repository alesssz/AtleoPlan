<?php

namespace App\Models;

use Database\Factories\PlanDayFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A training day of a plan, such as "Day A – Push".
 *
 * The id comes from the device and survives every save, because workout
 * sessions point to it. plan_id is set through the relation.
 */
#[Fillable(['id', 'name', 'position'])]
class PlanDay extends Model
{
    /** @use HasFactory<PlanDayFactory> */
    use HasFactory, HasUuids;

    /** A set's work in the estimate, rest excluded. */
    public const SET_SECONDS = 40;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['position' => 'integer'];
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    /**
     * @return HasMany<PlanItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PlanItem::class)->orderBy('position');
    }

    /**
     * How long the day takes, worked out and never stored: each set, warm-ups
     * included, is SET_SECONDS of work plus its exercise's rest. An estimate
     * in whole minutes, at least 1 for a day with sets. Reads `items.sets`,
     * which the caller loads.
     *
     * @param  int  $defaultRest  the user's rest, for an item that sets none
     */
    public function estimatedMinutes(int $defaultRest): int
    {
        $seconds = $this->items->sum(fn (PlanItem $item) => $item->sets->count() * (self::SET_SECONDS + ($item->rest_seconds ?? $defaultRest)));

        return $seconds === 0 ? 0 : max(1, (int) round($seconds / 60));
    }
}
