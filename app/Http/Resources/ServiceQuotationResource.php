<?php

namespace App\Http\Resources;

use App\Models\ServiceQuotation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ServiceQuotation
 */
class ServiceQuotationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'package_snapshot' => $this->package_snapshot,
            'addons_snapshot' => $this->addons_snapshot ?? [],
            'base_price' => $this->base_price,
            'addons_total' => $this->addons_total,
            'discount_amount' => $this->discount_amount,
            'total_price' => $this->total_price,
            'estimated_days_min' => $this->estimated_days_min,
            'estimated_days_max' => $this->estimated_days_max,
            'client_notes' => $this->client_notes,
            'chat_room_uuid' => $this->whenLoaded('chatRoom', fn (): ?string => $this->chatRoom?->uuid),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
