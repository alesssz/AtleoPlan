<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * How long a plan is meant to be followed, from when, and whether its owner
 * dismissed the notice that it is ending. All optional: a plan with no
 * duration never ends.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->smallInteger('duration_weeks')->nullable();
            // A day, not a moment: the user's own calendar day
            $table->date('starts_on')->nullable();
            $table->timestampTz('duration_notice_dismissed_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn(['duration_weeks', 'starts_on', 'duration_notice_dismissed_at']);
        });
    }
};
