<?php

namespace App\Http\Requests\Admin;

use App\Enums\AddonCategory;
use App\Enums\AddonPricingMode;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreServiceAddonRequest extends FormRequest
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
        $maxPercent = $this->input('pricing_mode') === AddonPricingMode::Percentage->value ? ['max:500'] : [];

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:100', Rule::unique('service_addons', 'slug')],
            'category' => ['required', 'string', Rule::enum(AddonCategory::class)],
            'description' => ['nullable', 'string', 'max:2000'],
            'pricing_mode' => ['required', 'string', Rule::enum(AddonPricingMode::class)],
            'price_value' => ['required', 'integer', 'min:0', ...$maxPercent],
            'extra_days' => ['integer', 'min:0', 'max:180'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ];
    }
}
