<?php

namespace App\Http\Controllers;

use App\Models\IncomePlan;
use App\Services\IncomePlannerService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class IncomePlanController extends Controller
{
    public function index(Request $request, IncomePlannerService $planner)
    {
        return Inertia::render('Incomes/Planner', [
            ...$planner->forUser($request->user()),
            'selectedIncome' => $request->integer('renda') ?: null,
            'selectedPlan' => $request->integer('plano') ?: null,
        ]);
    }

    public function store(Request $request)
    {
        $plan = $request->user()->incomePlans()->create($this->validated($request));

        return redirect()->route('incomes.planner', ['plano' => $plan->id])->with('success', 'Plano guardado.');
    }

    public function update(Request $request, IncomePlan $incomePlan)
    {
        $this->authorize('update', $incomePlan);

        $incomePlan->update($this->validated($request));

        return redirect()->route('incomes.planner', ['plano' => $incomePlan->id])->with('success', 'Plano atualizado.');
    }

    public function destroy(IncomePlan $incomePlan)
    {
        $this->authorize('delete', $incomePlan);

        $incomePlan->delete();

        return redirect()->back()->with('success', 'Plano apagado.');
    }

    private function validated(Request $request): array
    {
        $now = Carbon::now()->startOfMonth();

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'income_id' => ['nullable', 'integer', Rule::exists('incomes', 'id')->where('user_id', $request->user()->id)],
            'amount' => 'required|numeric|min:1|max:999999999',
            'months' => 'required|integer|min:2|max:'.IncomePlan::MAX_MONTHS,
            'start_month' => [
                'required', 'date_format:Y-m',
                'after_or_equal:'.$now->copy()->subYears(5)->format('Y-m'),
                'before_or_equal:'.$now->copy()->addMonths(IncomePlannerService::MAX_START_AHEAD)->format('Y-m'),
            ],
            'wants_pct' => 'required|integer|min:0|max:100',
            'savings_pct' => ['required', 'integer', 'min:0', 'max:'.max(0, 100 - $request->integer('wants_pct'))],
            'other_income' => 'required|numeric|min:0|max:999999999',
        ], [
            'name.required' => 'Dê um nome ao plano.',
            'savings_pct.max' => 'Desejos e poupança não podem passar de 100%.',
        ]);

        $data['start_month'] .= '-01';

        return $data;
    }
}
