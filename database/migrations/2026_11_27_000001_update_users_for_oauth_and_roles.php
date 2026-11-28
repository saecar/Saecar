<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('password')->nullable()->change();
            $table->string('role', 32)->default('client')->after('password')->index();
            $table->string('avatar_url', 2048)->nullable()->after('role');
            $table->string('github_username')->nullable()->after('avatar_url')->index();
            $table->timestamp('last_seen_at')->nullable()->after('remember_token');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['role']);
            $table->dropIndex(['github_username']);
            $table->dropColumn(['role', 'avatar_url', 'github_username', 'last_seen_at']);
            $table->string('password')->nullable(false)->change();
        });
    }
};
