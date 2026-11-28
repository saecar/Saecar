<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'avatar_url' => $this->avatar_url,
            'github_username' => $this->github_username,
            'role' => $this->role->value,
            'is_owner' => $this->isOwner(),
            'last_seen_at' => $this->last_seen_at?->toIso8601String(),
        ];
    }
}
