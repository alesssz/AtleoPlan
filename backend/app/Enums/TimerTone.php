<?php

namespace App\Enums;

/**
 * The sounds of the end of a rest or of a timed set's target, in
 * `users.timer_tone`. Synthesised by the app, with no sound file: the
 * frontend draws each in src/lib/alarm.ts, under the same names.
 */
enum TimerTone: string
{
    case Beeps = 'beeps';
    case Marimba = 'marimba';
    case MarimbaUp = 'marimba_up';
    case Doorbell = 'doorbell';
    case TubularBell = 'tubular_bell';
    case BoxingBell = 'boxing_bell';
    case BoxingBellOnce = 'boxing_bell_once';
    case SingingBowl = 'singing_bowl';
    case Pling = 'pling';
    case Arpeggio = 'arpeggio';
    case LevelUp = 'level_up';
    case SoftBeeps = 'soft_beeps';
}
