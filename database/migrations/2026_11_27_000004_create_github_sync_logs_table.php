<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('github_sync_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('delivery_id')->nullable()->unique();
            $table->string('trigger_source', 32)->index();
            $table->string('event_type', 64)->nullable();
            $table->string('repo_full_name')->nullable()->index();
            $table->string('status', 32)->index();
            $table->jsonb('payload_summary')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('github_sync_logs');
    }
};
