<?php

namespace App\Http\Resources;

use App\Models\ChatMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ChatMessage
 */
class ChatMessageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'message_type' => $this->message_type->value,
            'body' => $this->body,
            'payload' => $this->payload,
            'edited_at' => $this->edited_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'sender' => $this->whenLoaded('sender', function (): ?array {
                $sender = $this->sender;

                if ($sender === null) {
                    return null;
                }

                return [
                    'id' => $sender->id,
                    'name' => $sender->name,
                    'avatar_url' => $sender->avatar_url,
                    'role' => $sender->role->value,
                ];
            }),
        ];
    }
}
