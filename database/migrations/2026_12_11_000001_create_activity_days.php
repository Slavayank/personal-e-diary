<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('widget_tokens', function (Blueprint $table): void {
            $table->boolean('activity_write')->default(false);
        });
        Schema::create('activity_days', function (Blueprint $table): void {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('date', 10);
            $table->unsignedInteger('total_ms');
            $table->json('apps');
            $table->json('sites');
            $table->timestamp('synced_at');
            $table->primary(['user_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_days');
        Schema::table('widget_tokens', function (Blueprint $table): void {
            $table->dropColumn('activity_write');
        });
    }
};
