<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\Paginates;
use App\Http\Requests\Concerns\ReadsMoments;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * GET /api/sessions:
 *
 *     /api/sessions                    all, the most recent first
 *     /api/sessions?status=open        those still in progress (Home's banner)
 *     /api/sessions?status=finished    history
 *     …&from=2026-11-01T00:00:00+01:00&to=2026-11-20T00:00:00+01:00
 *                                      started in that span, the device's
 *                                      midnights; either end may be left out
 *     …&page=2&per_page=20
 */
class ListSessionsRequest extends FormRequest
{
    use Paginates, ReadsMoments;

    private const PER_PAGE = 20;

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'in:open,finished'],
            ...$this->pageRules(),
            'from' => ['sometimes', 'date'],
            'to' => ['sometimes', 'date', Rule::when($this->filled('from'), 'after:from')],
        ];
    }

    /**
     * @return array{?CarbonImmutable, ?CarbonImmutable} the start, included, and the end, excluded; null where not asked
     */
    public function span(): array
    {
        return [$this->moment('from'), $this->moment('to')];
    }
}
