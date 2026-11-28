<?php

namespace App\Http\Resources;

use App\Models\ServiceAddon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ServiceAddon
 */
class ServiceAddonResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'category' => $this->category->value,
            'category_label' => $this->category->label(),
            'description' => $this->description,
            'pricing_mode' => $this->pricing_mode->value,
            'price_value' => $this->price_value,
            'extra_days' => $this->extra_days,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
        ];
    }
}
