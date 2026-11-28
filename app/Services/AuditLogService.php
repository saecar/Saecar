<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

class AuditLogService
{
    /**
     * @param  array<string, mixed>  $metadata
     */
    public function record(
        string $action,
        ?User $user = null,
        ?string $targetType = null,
        ?string $targetSlug = null,
        ?string $actor = null,
        ?string $ipAddress = null,
        array $metadata = [],
    ): AuditLog {
        return AuditLog::query()->create([
            'user_id' => $user?->id,
            'action' => $action,
            'target_type' => $targetType,
            'target_slug' => $targetSlug,
            'actor' => $actor ?? ($user !== null ? $user->email : 'system'),
            'ip_address' => $ipAddress,
            'metadata' => $metadata,
        ]);
    }
}
