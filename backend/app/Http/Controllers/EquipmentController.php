<?php

namespace App\Http\Controllers;

use App\Http\Resources\EquipmentResource;
use App\Models\Equipment;
use App\Support\LocalSort;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Read-only, sorted like MuscleController.
 */
class EquipmentController extends Controller
{
    /**
     * GET /api/equipment.
     */
    public function index(): AnonymousResourceCollection
    {
        $equipment = LocalSort::byName(Equipment::all());

        return EquipmentResource::collection($equipment);
    }
}
