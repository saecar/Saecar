<?php

namespace App\Services;

use App\Enums\ChatMessageType;
use App\Enums\ChatRoomStatus;
use App\Events\ChatMessageSent;
use App\Jobs\SendTelegramChatAlertJob;
use App\Models\ChatMessage;
use App\Models\ChatRoom;
use App\Models\User;
use App\Notifications\NewClientMessageNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class ChatService
{
    public function getOrCreateOpenRoomForClient(User $client, ?string $subject = null): ChatRoom
    {
        $existing = ChatRoom::query()
            ->where('user_id', $client->id)
            ->where('status', ChatRoomStatus::Open)
            ->latest('last_message_at')
            ->latest('id')
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        return ChatRoom::query()->create([
            'user_id' => $client->id,
            'subject' => $subject ?? 'Konsultasi Proyek Web',
            'status' => ChatRoomStatus::Open,
            'client_last_read_at' => now(),
            'last_message_at' => now(),
        ]);
    }

    /**
     * @param  array<string, mixed>|null  $payload
     */
    public function sendMessage(
        ChatRoom $room,
        User $sender,
        string $body,
        ChatMessageType $type = ChatMessageType::Text,
        ?array $payload = null,
    ): ChatMessage {
        $message = DB::transaction(function () use ($room, $sender, $body, $type, $payload): ChatMessage {
            $message = ChatMessage::query()->create([
                'chat_room_id' => $room->id,
                'user_id' => $sender->id,
                'message_type' => $type,
                'body' => trim($body),
                'payload' => $payload,
            ]);

            $roomUpdates = ['last_message_at' => $message->created_at ?? now()];

            if ($sender->isOwner()) {
                $roomUpdates['owner_last_read_at'] = now();
            } else {
                $roomUpdates['client_last_read_at'] = now();
            }

            $room->update($roomUpdates);

            return $message;
        });

        $message->load('sender');

        broadcast(new ChatMessageSent($message, $room->uuid))->toOthers();

        if (! $sender->isOwner()) {
            $this->notifyOwners($room, $message, $sender->name);
        }

        return $message;
    }

    public function markAsRead(ChatRoom $room, User $reader): void
    {
        if ($reader->isOwner()) {
            $room->update(['owner_last_read_at' => now()]);

            return;
        }

        $room->update(['client_last_read_at' => now()]);
    }

    private function notifyOwners(ChatRoom $room, ChatMessage $message, string $senderName): void
    {
        $owners = User::query()
            ->where('role', 'owner')
            ->get();

        if ($owners->isNotEmpty()) {
            Notification::send($owners, new NewClientMessageNotification($room, $message, $senderName));
        }

        $telegramToken = config('services.telegram.bot_token');
        $telegramChatId = config('services.telegram.chat_id');

        if (is_string($telegramToken) && $telegramToken !== '' && is_string($telegramChatId) && $telegramChatId !== '') {
            SendTelegramChatAlertJob::dispatch(
                roomUuid: $room->uuid,
                subject: $room->subject,
                senderName: $senderName,
                messagePreview: $message->body,
            );
        }
    }
}
