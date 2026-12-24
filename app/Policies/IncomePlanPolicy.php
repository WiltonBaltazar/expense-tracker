<?php

namespace App\Policies;

use App\Models\IncomePlan;
use App\Models\User;

class IncomePlanPolicy
{
    public function update(User $user, IncomePlan $plan): bool
    {
        return $user->id === $plan->user_id;
    }

    public function delete(User $user, IncomePlan $plan): bool
    {
        return $user->id === $plan->user_id;
    }
}
