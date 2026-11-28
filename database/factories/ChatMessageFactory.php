<?php

namespace Database\Factories;

use App\Enums\ChatMessageType;
use App\Models\ChatMessage;
use App\Models\ChatRoom;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ChatMessage>
 */
class ChatMessageFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'chat_room_id' => ChatRoom::factory(),
            'user_id' => User::factory(),
            'message_type' => ChatMessageType::Text,
            'body' => fake()->sentence(),
            'payload' => null,
            'edited_at' => null,
        ];
    }
}
