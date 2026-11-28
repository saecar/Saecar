<?php

namespace App\Events;

use App\Models\ChatMessage;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ChatMessageSent implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public readonly ChatMessage $chatMessage,
        public readonly string $roomUuid,
    ) {}

    /**
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel("chat.room.{$this->roomUuid}"),
            new PrivateChannel('admin.inbox'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'message.sent';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        $this->chatMessage->loadMissing('sender');
        $sender = $this->chatMessage->sender;

        return [
            'id' => $this->chatMessage->id,
            'chat_room_uuid' => $this->roomUuid,
            'sender' => $sender !== null ? [
                'id' => $sender->id,
                'name' => $sender->name,
                'avatar_url' => $sender->avatar_url,
                'role' => $sender->role->value,
            ] : [
                'id' => null,
                'name' => 'Pengguna',
                'avatar_url' => null,
                'role' => 'client',
            ],
            'message_type' => $this->chatMessage->message_type->value,
            'body' => $this->chatMessage->body,
            'payload' => $this->chatMessage->payload,
            'created_at' => $this->chatMessage->created_at?->toIso8601String(),
        ];
    }
}
