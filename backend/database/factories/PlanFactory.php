<?php

namespace Database\Factories;

use App\Models\Plan;
use App\Models\PlanDay;
use App\Models\PlanItem;
use App\Models\PlanSet;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * A plan with no days, owned by a new user. Tests add the levels they need:
 *
 *     Plan::factory()->for($user)->withDays(days: 2, items: 3, sets: 4)->create();
 *
 * @extends Factory<Plan>
 */
class PlanFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->randomElement(['Push Pull Legs', 'Full body', 'Upper lower', 'Strength 5x5']),
            'goal' => null,
            'notes' => null,
            'version' => 1,
        ];
    }

    /**
     * With days, each with exercises, each with sets.
     */
    public function withDays(int $days = 1, int $items = 1, int $sets = 0): static
    {
        $day = PlanDay::factory()->count($days);
        if ($items > 0) {
            $item = PlanItem::factory()->count($items);
            $day = $day->has($sets > 0 ? $item->has(PlanSet::factory()->count($sets), 'sets') : $item, 'items');
        }

        return $this->has($day, 'days');
    }

    /**
     * The user's, and their active plan. On that very model: a state reading
     * the plan's owner back would leave the test's $user stale, and the
     * request made as $user would not see the plan active.
     */
    public function activeFor(User $user): static
    {
        return $this->for($user)->afterCreating(fn (Plan $plan) => $user->activePlan()->associate($plan)->save());
    }

    public function archived(): static
    {
        return $this->state(fn (array $attributes) => [
            'archived_at' => now(),
        ]);
    }
}
