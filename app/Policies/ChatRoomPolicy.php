<?php

namespace App\Policies;

use App\Models\ChatRoom;
use App\Models\User;

class ChatRoomPolicy
{
    public function view(User $user, ChatRoom $chatRoom): bool
    {
        return $user->isOwner() || $chatRoom->user_id === $user->id;
    }

    public function sendMessage(User $user, ChatRoom $chatRoom): bool
    {
        return $this->view($user, $chatRoom);
    }

    public function markAsRead(User $user, ChatRoom $chatRoom): bool
    {
        return $this->view($user, $chatRoom);
    }

    public function updateStatus(User $user, ChatRoom $chatRoom): bool
    {
        return $user->isOwner();
    }
}
