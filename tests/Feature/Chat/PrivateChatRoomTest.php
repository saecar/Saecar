<?php

use App\Enums\ChatRoomStatus;
use App\Events\ChatMessageSent;
use App\Jobs\SendTelegramChatAlertJob;
use App\Models\ChatMessage;
use App\Models\ChatRoom;
use App\Models\User;
use App\Notifications\NewClientMessageNotification;
use App\Policies\ChatRoomPolicy;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;

test('client cannot view or send messages in another clients private room', function () {
    $clientA = User::factory()->create();
    $clientB = User::factory()->create();

    $roomB = ChatRoom::factory()->create(['user_id' => $clientB->id]);
    ChatMessage::factory()->create([
        'chat_room_id' => $roomB->id,
        'user_id' => $clientB->id,
        'body' => 'Pesan rahasia klien B',
    ]);

    $this->actingAs($clientA)
        ->getJson("/api/v1/chat/rooms/{$roomB->uuid}/messages")
        ->assertForbidden();

    $this->actingAs($clientA)
        ->postJson("/api/v1/chat/rooms/{$roomB->uuid}/messages", [
            'body' => 'Halo menyusup',
        ])
        ->assertForbidden();

    $this->actingAs($clientA)
        ->postJson("/api/v1/chat/rooms/{$roomB->uuid}/read")
        ->assertForbidden();

    $this->actingAs($clientA)
        ->getJson('/api/v1/chat/rooms')
        ->assertOk()
        ->assertJsonCount(0, 'data');
});

test('client can open own room send message and trigger realtime broadcast and owner alerts', function () {
    $owner = User::factory()->owner()->create();
    $client = User::factory()->create(['name' => 'Andi']);

    config()->set('services.telegram.bot_token', 'tg-token-123');
    config()->set('services.telegram.chat_id', '999888');

    $roomResponse = $this->actingAs($client)->postJson('/api/v1/chat/rooms', [
        'subject' => 'Diskusi Website Toko',
    ]);

    $roomResponse->assertOk();
    $roomUuid = $roomResponse->json('data.uuid');

    Event::fake([ChatMessageSent::class]);
    Notification::fake();
    Queue::fake([SendTelegramChatAlertJob::class]);

    $msgResponse = $this->actingAs($client)->postJson("/api/v1/chat/rooms/{$roomUuid}/messages", [
        'body' => 'Halo kak, mau tanya estimasi pengerjaan.',
    ]);

    $msgResponse->assertCreated()
        ->assertJsonPath('data.body', 'Halo kak, mau tanya estimasi pengerjaan.');

    Event::assertDispatched(ChatMessageSent::class, function (ChatMessageSent $event) use ($roomUuid): bool {
        return $event->roomUuid === $roomUuid;
    });

    Notification::assertSentTo($owner, NewClientMessageNotification::class);
    Queue::assertPushed(SendTelegramChatAlertJob::class);
});

test('owner can view all client rooms reply and update room status without notifying self', function () {
    $owner = User::factory()->owner()->create();
    $client = User::factory()->create();
    $room = ChatRoom::factory()->create(['user_id' => $client->id]);

    Event::fake([ChatMessageSent::class]);
    Notification::fake();

    $this->actingAs($owner)
        ->getJson('/api/v1/chat/rooms')
        ->assertOk()
        ->assertJsonCount(1, 'data');

    $this->actingAs($owner)
        ->postJson("/api/v1/chat/rooms/{$room->uuid}/messages", [
            'body' => 'Siap, silakan kirim detail fiturnya.',
        ])
        ->assertCreated();

    Notification::assertNothingSent();

    $this->actingAs($owner)
        ->patchJson("/api/v1/chat/rooms/{$room->uuid}/status", [
            'status' => ChatRoomStatus::Resolved->value,
        ])
        ->assertOk()
        ->assertJsonPath('data.status', ChatRoomStatus::Resolved->value);

    $this->actingAs($client)
        ->patchJson("/api/v1/chat/rooms/{$room->uuid}/status", [
            'status' => ChatRoomStatus::Open->value,
        ])
        ->assertForbidden();
});

test('chat room policy isolates clients and allows owner', function () {
    $policy = new ChatRoomPolicy;
    $owner = User::factory()->owner()->create();
    $clientA = User::factory()->create();
    $clientB = User::factory()->create();
    $roomA = ChatRoom::factory()->create(['user_id' => $clientA->id]);

    expect($policy->view($clientA, $roomA))->toBeTrue()
        ->and($policy->view($clientB, $roomA))->toBeFalse()
        ->and($policy->view($owner, $roomA))->toBeTrue()
        ->and($policy->updateStatus($clientA, $roomA))->toBeFalse()
        ->and($policy->updateStatus($owner, $roomA))->toBeTrue();
});

test('message sender or owner can soft delete message while other client cannot', function () {
    $owner = User::factory()->owner()->create();
    $clientA = User::factory()->create();
    $clientB = User::factory()->create();
    $roomA = ChatRoom::factory()->create(['user_id' => $clientA->id]);
    $message = ChatMessage::factory()->create([
        'chat_room_id' => $roomA->id,
        'user_id' => $clientA->id,
    ]);

    $this->actingAs($clientB)
        ->deleteJson("/api/v1/chat/messages/{$message->id}")
        ->assertForbidden();

    $this->actingAs($owner)
        ->deleteJson("/api/v1/chat/messages/{$message->id}")
        ->assertOk();

    $this->assertSoftDeleted('chat_messages', ['id' => $message->id]);
});
