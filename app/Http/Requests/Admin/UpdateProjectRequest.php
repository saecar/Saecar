<?php

namespace App\Http\Requests\Admin;

use App\Enums\ProjectCategory;
use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProjectRequest extends FormRequest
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
        /** @var Project|null $project */
        $project = $this->route('project');

        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'string',
                'max:80',
                Rule::unique('projects', 'slug')->ignore($project?->id),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'content' => ['nullable', 'string'],
            'image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_path' => ['nullable', 'string', 'max:2048'],
            'link_demo' => ['nullable', 'url', 'max:2048'],
            'link_github' => ['nullable', 'url', 'max:2048'],
            'stacks' => ['nullable', 'array', 'max:30'],
            'stacks.*' => ['string', 'max:50'],
            'category' => ['sometimes', 'string', Rule::enum(ProjectCategory::class)],
            'is_show' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_custom_locked' => ['sometimes', 'boolean'],
            'source_repo' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
