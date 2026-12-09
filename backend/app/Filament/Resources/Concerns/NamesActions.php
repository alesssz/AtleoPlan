<?php

namespace App\Filament\Resources\Concerns;

use BackedEnum;
use UnitEnum;

/**
 * For a resource that answers getAuthorizationResponse() itself: Filament
 * names the action with a string or with one of its enums.
 */
trait NamesActions
{
    /**
     * @return string such as `viewAny` or `forceDelete`
     */
    protected static function actionName(string|UnitEnum $action): string
    {
        return match (true) {
            $action instanceof BackedEnum => (string) $action->value,
            $action instanceof UnitEnum => $action->name,
            default => $action,
        };
    }
}
