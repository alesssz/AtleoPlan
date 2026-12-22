<?php

namespace App\Policies;

use App\Models\User;
use App\Models\WorkoutSession;

/**
 * A workout is its owner's only.
 *
 * PUT /api/sessions/{id} creates the session when the id is new, so there may
 * be no row to ask about: SaveWorkoutSession asks update() only for a known id.
 */
class WorkoutSessionPolicy
{
    public function view(User $user, WorkoutSession $session): bool
    {
        return $session->user_id === $user->id;
    }

    public function update(User $user, WorkoutSession $session): bool
    {
        return $session->user_id === $user->id;
    }

    public function delete(User $user, WorkoutSession $session): bool
    {
        return $session->user_id === $user->id;
    }
}
