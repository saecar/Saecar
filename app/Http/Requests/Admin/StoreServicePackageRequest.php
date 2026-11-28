<?php

namespace App\Http\Requests\Admin;

use App\Enums\ServicePriceType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreServicePackageRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:100', Rule::unique('service_packages', 'slug')],
            'tagline' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'base_price' => ['required', 'integer', 'min:0'],
            'price_type' => ['required', 'string', Rule::enum(ServicePriceType::class)],
            'currency' => ['sometimes', 'string', 'size:3'],
            'estimated_days_min' => ['required', 'integer', 'min:1', 'max:365'],
            'estimated_days_max' => ['required', 'integer', 'gte:estimated_days_min', 'max:365'],
            'features' => ['nullable', 'array', 'max:30'],
            'features.*' => ['string', 'max:255'],
            'is_popular' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ];
    }
}
