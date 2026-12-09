<?php

namespace App\Http\Requests\Concerns;

use Carbon\CarbonImmutable;

/**
 * A moment of the query string, in UTC: a query writes a date without its
 * offset, so `+01:00` kept would move it by an hour.
 */
trait ReadsMoments
{
    /**
     * Null when not sent; read after validation, which checked the date.
     */
    protected function moment(string $key): ?CarbonImmutable
    {
        return $this->filled($key) ? CarbonImmutable::parse((string) $this->query($key))->utc() : null;
    }
}
