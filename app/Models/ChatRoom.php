<?php

namespace App\Models;

use App\Enums\ChatRoomStatus;
use Database\Factories\ChatRoomFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $uuid
 * @property int $user_id
 * @property string $subject
 * @property ChatRoomStatus $status
 * @property Carbon|null $client_last_read_at
 * @property Carbon|null $owner_last_read_at
 * @property Carbon|null $last_message_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'uuid',
    'user_id',
    'subject',
    'status',
    'client_last_read_at',
    'owner_last_read_at',
    'last_message_at',
])]
class ChatRoom extends Model
{
    /** @use HasFactory<ChatRoomFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'subject' => 'Konsultasi Proyek',
        'status' => ChatRoomStatus::Open->value,
    ];

    protected static function booted(): void
    {
        static::creating(function (ChatRoom $room): void {
            if (empty($room->uuid)) {
                $room->uuid = (string) Str::uuid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ChatRoomStatus::class,
            'client_last_read_at' => 'datetime',
            'owner_last_read_at' => 'datetime',
            'last_message_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return HasMany<ChatMessage, $this>
     */
    public function messages(): HasMany
    {
        return $this->hasMany(ChatMessage::class);
    }

    /**
     * @return HasOne<ChatMessage, $this>
     */
    public function latestMessage(): HasOne
    {
        return $this->hasOne(ChatMessage::class)->latestOfMany();
    }

    /**
     * @return HasMany<ServiceQuotation, $this>
     */
    public function quotations(): HasMany
    {
        return $this->hasMany(ServiceQuotation::class);
    }

    /**
     * @return HasOne<ServiceQuotation, $this>
     */
    public function latestQuotation(): HasOne
    {
        return $this->hasOne(ServiceQuotation::class)->latestOfMany();
    }
}
