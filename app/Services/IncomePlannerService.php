<?php

namespace App\Services;

use App\Models\Debt;
use App\Models\Expense;
use App\Models\Income;
use App\Models\IncomePlan;
use App\Models\User;
use Carbon\Carbon;

/** What the planner needs to know about the user. The simulation itself runs in the browser. */
class IncomePlannerService
{
    /** How far ahead a plan may start. */
    public const MAX_START_AHEAD = 12;

    public function __construct(
        private FinancialSplitterService $splitter
    ) {}

    public function forUser(User $user): array
    {
        $user->loadMissing(['incomes', 'expenses', 'debts.payments', 'incomePlans', 'setting']);

        $now = Carbon::now()->startOfMonth();
        $plans = $user->incomePlans->sortByDesc('id')->values();
        $firstStart = $plans->pluck('start_month')->push($now)->min()->copy()->startOfMonth();

        // One-off income is not expected again, so it never counts as other income
        $regular = $this->splitter->getMonthlyIncomeBySource($user, $now)
            ->reject(fn (float $amount, string $key) => str_ends_with($key, '|unico'));

        return [
            'incomes' => $user->incomes->sortByDesc('received_at')->take(60)->map(fn (Income $i) => [
                'id' => $i->id,
                'source' => $i->source,
                'description' => $i->description,
                'amount' => (float) $i->amount,
                'one_off' => $i->frequency === 'unico',
                'received_at' => $i->received_at->format('Y-m-d'),
                'other_income' => round($regular->except("{$i->source}|{$i->frequency}")->sum(), 2),
            ])->values()->all(),
            'regularIncome' => round($regular->sum(), 2),
            'split' => [
                'wants' => (int) round((float) ($user->setting?->wants_pct ?? 30)),
                'savings' => (int) round((float) ($user->setting?->savings_pct ?? 20)),
            ],
            'bills' => $this->bills($user, $firstStart, $now->copy()->addMonths(self::MAX_START_AHEAD + IncomePlan::MAX_MONTHS - 1)),
            'everydayAverage' => $this->everydayAverage($user, $now),
            'plans' => $plans->map(fn (IncomePlan $p) => [
                'id' => $p->id,
                'income_id' => $p->income_id,
                'name' => $p->name,
                'amount' => (float) $p->amount,
                'months' => $p->months,
                'start_month' => $p->start_month->format('Y-m'),
                'wants_pct' => $p->wants_pct,
                'savings_pct' => $p->savings_pct,
                'other_income' => (float) $p->other_income,
            ])->all(),
            'currentMonth' => $now->format('Y-m'),
            'maxStart' => $now->copy()->addMonths(self::MAX_START_AHEAD)->format('Y-m'),
            'maxMonths' => IncomePlan::MAX_MONTHS,
        ];
    }

    /** @return array<string, float> recurring expenses and planned debt payments due in each month */
    private function bills(User $user, Carbon $from, Carbon $to): array
    {
        $recurring = $user->expenses->where('is_recurring', true);
        $thisMonth = Carbon::now()->startOfMonth();
        $bills = [];

        for ($month = $from->copy(); $month->lte($to); $month->addMonth()) {
            $bills[$month->format('Y-m')] = round($recurring
                ->filter(fn (Expense $e) => $e->appliesInMonth($month))
                ->sum(fn (Expense $e) => $e->amountInMonth())
                + $user->debts->sum(fn (Debt $d) => $d->plannedPayment((int) round($thisMonth->diffInMonths($month)))), 2);
        }

        return $bills;
    }

    /** Typical monthly spending outside the recurring bills, from the last three full months with records. */
    private function everydayAverage(User $user, Carbon $now): ?float
    {
        $from = $now->copy()->subMonths(3);
        $months = $user->expenses
            ->filter(fn (Expense $e) => ! $e->is_recurring && $e->debt_id === null && $e->spent_at->gte($from) && $e->spent_at->lt($now))
            ->groupBy(fn (Expense $e) => $e->spent_at->format('Y-m'))
            ->map(fn ($items) => $items->sum(fn (Expense $e) => (float) $e->amount));

        return $months->isEmpty() ? null : round($months->avg(), 2);
    }
}
