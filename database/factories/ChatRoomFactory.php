<?php

namespace Database\Factories;

use App\Enums\ChatRoomStatus;
use App\Models\ChatRoom;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ChatRoom>
 */
class ChatRoomFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'user_id' => User::factory(),
            'subject' => 'Konsultasi Proyek Web',
            'status' => ChatRoomStatus::Open,
            'client_last_read_at' => now(),
            'owner_last_read_at' => null,
            'last_message_at' => now(),
        ];
    }
}
