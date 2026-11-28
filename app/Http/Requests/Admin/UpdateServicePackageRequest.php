<?php

namespace App\Http\Requests\Admin;

use App\Enums\ServicePriceType;
use App\Models\ServicePackage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServicePackageRequest extends FormRequest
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
        /** @var ServicePackage|null $package */
        $package = $this->route('servicePackage');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'string',
                'max:100',
                Rule::unique('service_packages', 'slug')->ignore($package?->id),
            ],
            'tagline' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'base_price' => ['sometimes', 'integer', 'min:0'],
            'price_type' => ['sometimes', 'string', Rule::enum(ServicePriceType::class)],
            'currency' => ['sometimes', 'string', 'size:3'],
            'estimated_days_min' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'estimated_days_max' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'features' => ['nullable', 'array', 'max:30'],
            'features.*' => ['string', 'max:255'],
            'is_popular' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
