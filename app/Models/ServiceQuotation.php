<?php

namespace App\Models;

use App\Enums\QuotationStatus;
use Database\Factories\ServiceQuotationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int $user_id
 * @property int|null $service_package_id
 * @property int|null $chat_room_id
 * @property array<string, mixed> $package_snapshot
 * @property array<int, array<string, mixed>>|null $addons_snapshot
 * @property int $base_price
 * @property int $addons_total
 * @property int $discount_amount
 * @property int $total_price
 * @property int $estimated_days_min
 * @property int $estimated_days_max
 * @property string|null $client_notes
 * @property QuotationStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'code',
    'user_id',
    'service_package_id',
    'chat_room_id',
    'package_snapshot',
    'addons_snapshot',
    'base_price',
    'addons_total',
    'discount_amount',
    'total_price',
    'estimated_days_min',
    'estimated_days_max',
    'client_notes',
    'status',
])]
class ServiceQuotation extends Model
{
    /** @use HasFactory<ServiceQuotationFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'addons_total' => 0,
        'discount_amount' => 0,
        'estimated_days_min' => 0,
        'estimated_days_max' => 0,
        'status' => QuotationStatus::Draft->value,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'package_snapshot' => 'array',
            'addons_snapshot' => 'array',
            'base_price' => 'integer',
            'addons_total' => 'integer',
            'discount_amount' => 'integer',
            'total_price' => 'integer',
            'estimated_days_min' => 'integer',
            'estimated_days_max' => 'integer',
            'status' => QuotationStatus::class,
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<ServicePackage, $this>
     */
    public function servicePackage(): BelongsTo
    {
        return $this->belongsTo(ServicePackage::class);
    }

    /**
     * @return BelongsTo<ChatRoom, $this>
     */
    public function chatRoom(): BelongsTo
    {
        return $this->belongsTo(ChatRoom::class);
    }
}
