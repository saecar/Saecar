<?php

namespace App\Http\Resources;

use App\Models\ChatRoom;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ChatRoom
 */
class ChatRoomResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'subject' => $this->subject,
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'last_message_at' => $this->last_message_at?->toIso8601String(),
            'client_last_read_at' => $this->client_last_read_at?->toIso8601String(),
            'owner_last_read_at' => $this->owner_last_read_at?->toIso8601String(),
            'client' => $this->whenLoaded('client', function (): ?array {
                $client = $this->client;

                if ($client === null) {
                    return null;
                }

                return [
                    'id' => $client->id,
                    'name' => $client->name,
                    'avatar_url' => $client->avatar_url,
                    'github_username' => $client->github_username,
                ];
            }),
            'latest_message' => ChatMessageResource::make($this->whenLoaded('latestMessage')),
            'latest_quotation' => ServiceQuotationResource::make($this->whenLoaded('latestQuotation')),
        ];
    }
}
