<?php

namespace App\Http\Requests\Automation;

use App\Enums\ProjectCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SyncStudioProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:2000'],
            'content' => ['nullable', 'string'],
            'image_path' => ['nullable', 'string', 'max:2048'],
            'link_demo' => ['nullable', 'url', 'max:2048'],
            'link_github' => ['nullable', 'url', 'max:2048'],
            'stacks' => ['nullable', 'array', 'max:30'],
            'stacks.*' => ['string', 'max:50'],
            'category' => ['nullable', 'string', Rule::enum(ProjectCategory::class)],
            'is_show' => ['nullable', 'boolean'],
            'is_featured' => ['nullable', 'boolean'],
            'source_repo' => ['nullable', 'string', 'max:255'],
            'force_overwrite' => ['nullable', 'boolean'],
        ];
    }
}
