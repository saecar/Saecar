<?php

namespace App\Http\Requests\Pricing;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreQuotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'package_id' => [
                'required',
                'integer',
                Rule::exists('service_packages', 'id')->where('is_active', true),
            ],
            'addon_ids' => ['nullable', 'array'],
            'addon_ids.*' => [
                'integer',
                Rule::exists('service_addons', 'id')->where('is_active', true),
            ],
            'client_notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
