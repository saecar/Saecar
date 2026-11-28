<?php

use App\Models\ChatRoom;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('chat.room.{roomUuid}', function (User $user, string $roomUuid): bool {
    if ($user->isOwner()) {
        return true;
    }

    return ChatRoom::query()
        ->where('uuid', $roomUuid)
        ->where('user_id', $user->id)
        ->exists();
});

Broadcast::channel('admin.inbox', function (User $user): bool {
    return $user->isOwner();
});
