<?php

namespace App\Policies;

use App\Models\ChatMessage;
use App\Models\User;

class ChatMessagePolicy
{
    public function delete(User $user, ChatMessage $chatMessage): bool
    {
        return $user->isOwner() || $chatMessage->user_id === $user->id;
    }
}
