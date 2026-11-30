<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Which sound ends a rest or a timed set, which one counts "3, 2, 1", and
 * how loud the app's sounds are, 0 to 100 of the phone's own volume.
 * timer_sound stays the switch.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('timer_tone', 16)->default('beeps');
            $table->string('timer_tick', 16)->default('beep');
            $table->smallInteger('timer_volume')->default(50);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['timer_tone', 'timer_tick', 'timer_volume']);
        });
    }
};
