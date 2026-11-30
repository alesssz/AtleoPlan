<?php

namespace App\Enums;

/**
 * The sound of a countdown's "3, 2, 1" and of its start, in
 * `users.timer_tick`: before a timed set starts and before a hold ends.
 * Drawn by src/lib/alarm.ts under the same names.
 */
enum TimerTick: string
{
    case Beep = 'beep';
    case Wood = 'wood';
    case Marimba = 'marimba';
    case Click = 'click';
    case Race = 'race';
}
