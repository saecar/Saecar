<?php

namespace App\Models;

use App\Enums\SyncStatus;
use App\Enums\SyncTriggerSource;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $project_id
 * @property string|null $delivery_id
 * @property SyncTriggerSource $trigger_source
 * @property string|null $event_type
 * @property string|null $repo_full_name
 * @property SyncStatus $status
 * @property array<string, mixed>|null $payload_summary
 * @property string|null $error_message
 * @property Carbon|null $processed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'project_id',
    'delivery_id',
    'trigger_source',
    'event_type',
    'repo_full_name',
    'status',
    'payload_summary',
    'error_message',
    'processed_at',
])]
class GithubSyncLog extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'trigger_source' => SyncTriggerSource::class,
            'status' => SyncStatus::class,
            'payload_summary' => 'array',
            'processed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
