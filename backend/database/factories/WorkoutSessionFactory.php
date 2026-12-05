<?php

namespace Database\Factories;

use App\Models\Exercise;
use App\Models\LoggedSet;
use App\Models\SessionExercise;
use App\Models\User;
use App\Models\WorkoutSession;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * A finished free workout of an hour, with no exercises.
 *
 * @extends Factory<WorkoutSession>
 */
class WorkoutSessionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'started_at' => now()->subHour(),
            'finished_at' => now(),
            'duration_seconds' => 3600,
        ];
    }

    /**
     * With one more exercise, after those already there, and these sets of
     * it in order.
     *
     * @param  list<array<string, mixed>>  $sets  each set's columns over LoggedSetFactory's 80 kg × 8
     */
    public function withSets(Exercise $exercise, array $sets): static
    {
        return $this->afterCreating(function (WorkoutSession $session) use ($exercise, $sets) {
            $row = SessionExercise::factory()->for($session, 'session')->for($exercise)
                ->create(['position' => $session->sessionExercises()->count()]);
            foreach ($sets as $position => $columns) {
                LoggedSet::factory()->for($row)->create(['position' => $position, ...$columns]);
            }
        });
    }

    /**
     * Still in progress.
     */
    public function open(): static
    {
        return $this->state(fn (array $attributes) => [
            'finished_at' => null,
            'duration_seconds' => null,
        ]);
    }
}
