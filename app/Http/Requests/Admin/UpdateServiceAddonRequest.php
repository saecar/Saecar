<?php

namespace App\Http\Requests\Admin;

use App\Enums\AddonCategory;
use App\Enums\AddonPricingMode;
use App\Models\ServiceAddon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServiceAddonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isOwner() ?? false;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var ServiceAddon|null $addon */
        $addon = $this->route('serviceAddon');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'string',
                'max:100',
                Rule::unique('service_addons', 'slug')->ignore($addon?->id),
            ],
            'category' => ['sometimes', 'string', Rule::enum(AddonCategory::class)],
            'description' => ['nullable', 'string', 'max:2000'],
            'pricing_mode' => ['sometimes', 'string', Rule::enum(AddonPricingMode::class)],
            'price_value' => ['sometimes', 'integer', 'min:0'],
            'extra_days' => ['sometimes', 'integer', 'min:0', 'max:180'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
