<?php

namespace App\Http\Controllers;

use App\Http\Resources\MuscleResource;
use App\Models\Muscle;
use App\Support\LocalSort;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Read-only, for the library's filter and the exercise editor. Every signed-in
 * user may read it.
 */
class MuscleController extends Controller
{
    /**
     * GET /api/muscles, sorted by name in the request's language (LocalSort).
     */
    public function index(): AnonymousResourceCollection
    {
        $muscles = LocalSort::byName(Muscle::all());

        return MuscleResource::collection($muscles);
    }
}
