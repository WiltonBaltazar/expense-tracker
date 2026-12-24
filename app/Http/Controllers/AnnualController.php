<?php

namespace App\Http\Controllers;

use App\Services\AnnualSummaryService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AnnualController extends Controller
{
    public function __invoke(Request $request, AnnualSummaryService $annual)
    {
        $user = $request->user();
        $currentYear = Carbon::now()->year;
        $firstYear = $annual->firstYear($user);
        $year = max($firstYear, min($currentYear, $request->integer('ano', $currentYear)));

        return Inertia::render('Annual/Index', [
            'summary' => $annual->forYear($user, $year),
            'firstYear' => $firstYear,
            'currentYear' => $currentYear,
        ]);
    }
}
