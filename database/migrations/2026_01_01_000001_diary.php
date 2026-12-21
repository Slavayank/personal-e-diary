<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->json('preferences')->nullable();
            $t->unsignedBigInteger('timer')->nullable();
        });
        Schema::create('owner_installations', function (Blueprint $t) {
            $t->id();
            $t->string('token_hash')->nullable();
            $t->timestamp('consumed_at')->nullable();
            $t->unsignedBigInteger('owner_user_id')->nullable();
        });
        DB::table('owner_installations')->insert(['id' => 1]);
        Schema::create('widget_tokens', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->string('token_hash')->unique();
            $t->timestamp('revoked_at')->nullable();
            $t->timestamps();
        });
        Schema::create('records', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->date('date');
            $t->string('kind');
            $t->string('source')->default('local');
            $t->string('ref')->nullable();
            $t->json('data');
            $t->timestamps();
            $t->unique(['user_id', 'source', 'kind', 'ref']);
            $t->index(['user_id', 'date']);
        });
    }

    public function down(): void
    {
        foreach (['records', 'widget_tokens', 'owner_installations'] as $table) {
            Schema::dropIfExists($table);
        }
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['preferences', 'timer']));
    }
};
