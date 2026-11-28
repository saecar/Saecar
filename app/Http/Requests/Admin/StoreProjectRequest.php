<?php

namespace App\Http\Requests\Admin;

use App\Enums\ProjectCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProjectRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:80', Rule::unique('projects', 'slug')],
            'description' => ['nullable', 'string', 'max:2000'],
            'content' => ['nullable', 'string'],
            'image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_path' => ['nullable', 'string', 'max:2048'],
            'link_demo' => ['nullable', 'url', 'max:2048'],
            'link_github' => ['nullable', 'url', 'max:2048'],
            'stacks' => ['nullable', 'array', 'max:30'],
            'stacks.*' => ['string', 'max:50'],
            'category' => ['required', 'string', Rule::enum(ProjectCategory::class)],
            'is_show' => ['boolean'],
            'is_featured' => ['boolean'],
            'is_custom_locked' => ['boolean'],
            'source_repo' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['integer', 'min:0'],
        ];
    }
}
