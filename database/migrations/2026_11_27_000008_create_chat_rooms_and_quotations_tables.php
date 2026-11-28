<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('chat_rooms', function (Blueprint $table): void {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('subject')->default('Konsultasi Proyek');
            $table->string('status', 32)->default('open')->index();
            $table->timestamp('client_last_read_at')->nullable();
            $table->timestamp('owner_last_read_at')->nullable();
            $table->timestamp('last_message_at')->nullable()->index();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });

        Schema::create('service_quotations', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 32)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_package_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('chat_room_id')->nullable()->constrained()->nullOnDelete();
            $table->jsonb('package_snapshot');
            $table->jsonb('addons_snapshot')->nullable();
            $table->unsignedBigInteger('base_price');
            $table->unsignedBigInteger('addons_total')->default(0);
            $table->unsignedBigInteger('discount_amount')->default(0);
            $table->unsignedBigInteger('total_price');
            $table->unsignedSmallInteger('estimated_days_min')->default(0);
            $table->unsignedSmallInteger('estimated_days_max')->default(0);
            $table->text('client_notes')->nullable();
            $table->string('status', 32)->default('draft')->index();
            $table->timestamps();
        });

        Schema::create('chat_messages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('chat_room_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('message_type', 32)->default('text');
            $table->text('body');
            $table->jsonb('payload')->nullable();
            $table->timestamp('edited_at')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['chat_room_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chat_messages');
        Schema::dropIfExists('service_quotations');
        Schema::dropIfExists('chat_rooms');
    }
};
