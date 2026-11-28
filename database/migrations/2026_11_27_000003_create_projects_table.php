<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table): void {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->text('content')->nullable();
            $table->string('image_path', 2048)->nullable();
        $table->string('thumbnail', 2048)->nullable();
            $table->string('link_demo', 2048)->nullable();
            $table->string('link_github', 2048)->nullable();
            $table->jsonb('stacks')->nullable();
            $table->string('category', 32)->default('web')->index();
            $table->boolean('is_show')->default(true)->index();
            $table->boolean('is_featured')->default(false)->index();
            $table->boolean('auto_generated')->default(false);
            $table->boolean('is_custom_locked')->default(false);
            $table->string('source_repo')->nullable()->index();
            $table->unsignedBigInteger('github_repo_id')->nullable()->unique();
            $table->unsignedInteger('stars_count')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
