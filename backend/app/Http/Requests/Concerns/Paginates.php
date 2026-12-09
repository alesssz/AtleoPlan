<?php

namespace App\Http\Requests\Concerns;

/**
 * A list sent a page at a time: `page`, and `per_page` up to 100 so that no
 * request asks for everything. The request using it declares PER_PAGE, its
 * page size when none is asked.
 */
trait Paginates
{
    /**
     * @return array<string, list<string>>
     */
    protected function pageRules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }

    public function perPage(): int
    {
        return $this->integer('per_page', self::PER_PAGE);
    }
}
