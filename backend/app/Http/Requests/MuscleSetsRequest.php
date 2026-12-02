<?php

namespace App\Http\Requests;

/**
 * GET /api/progress/muscle-sets?from=…&to=…: the same span as the calendar's,
 * the device's midnights, at most a year.
 */
class MuscleSetsRequest extends SessionCalendarRequest {}
