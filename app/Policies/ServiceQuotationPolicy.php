<?php

namespace App\Policies;

use App\Models\ServiceQuotation;
use App\Models\User;

class ServiceQuotationPolicy
{
    public function view(User $user, ServiceQuotation $quotation): bool
    {
        return $user->isOwner() || $quotation->user_id === $user->id;
    }

    public function updateStatus(User $user, ServiceQuotation $quotation): bool
    {
        return $user->isOwner();
    }
}
