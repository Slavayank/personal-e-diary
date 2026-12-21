<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sync_times', function (Blueprint $t) {
            $t->foreignId('user_id')->constrained();
            $t->string('source');
            $t->timestamp('at');
            $t->primary(['user_id', 'source']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sync_times');
    }
};
