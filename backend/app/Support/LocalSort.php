<?php

namespace App\Support;

use Collator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

/**
 * Translated names sorted in PHP, for lists of a handful of rows: Collator
 * puts accents and capitals where a reader of the app's language expects,
 * where sortBy() compares bytes ("Zaino" before "addome").
 */
final class LocalSort
{
    /**
     * @template TModel of Model
     *
     * @param  Collection<int, TModel>  $models  each with a `name`
     * @return Collection<int, TModel>
     */
    public static function byName(Collection $models): Collection
    {
        $collator = new Collator(app()->getLocale());

        return $models->sort(fn (Model $a, Model $b) => $collator->compare($a->name, $b->name))->values();
    }
}
