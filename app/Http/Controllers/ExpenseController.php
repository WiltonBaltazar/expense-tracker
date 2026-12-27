<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Services\SpendingInsightsService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ExpenseController extends Controller
{
    public function __construct(
        private SpendingInsightsService $insights
    ) {}

    public function index(Request $request)
    {
        $user = $request->user();
        $month = $request->query('month')
            ? Carbon::parse($request->query('month'))
            : Carbon::now();

        // Clamp to subscription start month
        $subscriptionStart = $user->subscriptionStartMonth();
        if ($month->lt($subscriptionStart)) {
            $month = $subscriptionStart;
        }

        $startOfMonth = $month->copy()->startOfMonth();
        $endOfMonth = $month->copy()->endOfMonth();

        // One-time expenses for this month
        $oneTimeExpenses = $user->expenses()
            ->where('is_recurring', false)
            ->whereBetween('spent_at', [$startOfMonth, $endOfMonth])
            ->orderByDesc('spent_at')
            ->get();

        // Recurring expenses that started on or before this month
        $recurringExpenses = $user->expenses()
            ->where('is_recurring', true)
            ->where('spent_at', '<=', $endOfMonth)
            ->orderByDesc('spent_at')
            ->get()
            ->filter(fn ($expense) => $expense->appliesInMonth($month))
            ->values();

        // Monthly totals for summary
        $allExpenses = $oneTimeExpenses->concat($recurringExpenses);
        $monthTotal = $allExpenses->sum(fn (Expense $e) => $e->amountInMonth());
        $byBucket = [
            'necessidades' => $allExpenses->where('bucket', 'necessidades')->sum(fn (Expense $e) => $e->amountInMonth()),
            'desejos' => $allExpenses->where('bucket', 'desejos')->sum(fn (Expense $e) => $e->amountInMonth()),
        ];

        // ── Budget limits ──────────────────────────────────────────────────────
        $budgetLimits = $user->budgetLimits()->get();

        // Spending per category this month (all expenses)
        $categoryTotals = $allExpenses
            ->groupBy('category')
            ->map(fn ($items) => (float) $items->sum(fn (Expense $e) => $e->amountInMonth()))
            ->toArray();

        // ── Spending Insights ──────────────────────────────────────────────────
        // Same stretch of the previous month, so a month in progress compares fairly
        $lastAllExpenses = $this->insights->previousPeriodExpenses($user, $month);

        $lastCategoryTotals = $lastAllExpenses
            ->groupBy('category')
            ->map(fn ($items) => (float) $items->sum(fn (Expense $e) => $e->amountInMonth()))
            ->toArray();

        // Top 3 categories this month
        $topCategories = collect($categoryTotals)
            ->sortDesc()
            ->take(3)
            ->map(fn ($amount, $category) => [
                'category' => $category,
                'amount' => $amount,
                'pct' => $monthTotal > 0 ? round(($amount / $monthTotal) * 100) : 0,
            ])
            ->values()
            ->toArray();

        // Month-over-month changes for categories present in both months
        $momChanges = [];
        foreach ($categoryTotals as $category => $current) {
            $previous = $lastCategoryTotals[$category] ?? null;
            if ($previous === null || $previous == 0) continue;
            $change = round((($current - $previous) / $previous) * 100);
            if (abs($change) >= 10) { // only surface meaningful changes
                $momChanges[] = [
                    'category' => $category,
                    'current' => $current,
                    'previous' => $previous,
                    'change_pct' => $change,
                ];
            }
        }

        // Sort by absolute change descending, take top 4
        usort($momChanges, fn ($a, $b) => abs($b['change_pct']) <=> abs($a['change_pct']));
        $momChanges = array_slice($momChanges, 0, 4);

        $insights = [
            'topCategories' => $topCategories,
            'momChanges' => $momChanges,
            'comparisonLabel' => $this->insights->comparisonLabel($month),
            'lastMonthTotal' => (float) $lastAllExpenses->sum(fn (Expense $e) => $e->amountInMonth()),
        ];

        return Inertia::render('Expenses/Index', [
            'expenses' => $oneTimeExpenses,
            'recurringExpenses' => $recurringExpenses,
            'monthTotal' => $monthTotal,
            'byBucket' => $byBucket,
            'currentMonth' => $month->format('Y-m'),
            'currentMonthLabel' => $month->translatedFormat('F Y'),
            'budgetLimits' => $budgetLimits,
            'categoryTotals' => $categoryTotals,
            'insights' => $insights,
        ]);
    }

    public function store(Request $request)
    {
        $request->user()->expenses()->create($this->validated($request));

        return redirect()->back()->with('success', 'Despesa registrada com sucesso!');
    }

    public function update(Request $request, Expense $expense)
    {
        $this->authorize('update', $expense);

        $validated = $this->validated($request, $expense);
        $from = $request->validate(['apply_from' => 'nullable|date_format:Y-m'])['apply_from'] ?? null;

        if ($from && $expense->is_recurring && $validated['is_recurring']) {
            $this->changeFrom($expense, $validated, Carbon::createFromFormat('!Y-m', $from));
        } else {
            $expense->update($validated);
        }

        return redirect()->back()->with('success', 'Despesa atualizada com sucesso!');
    }

    /** Stops a recurring expense. The months already charged stay as they were. */
    public function end(Request $request, Expense $expense)
    {
        $this->authorize('update', $expense);
        abort_unless($expense->is_recurring, 404);

        $data = $request->validate(['last_month' => 'required|date_format:Y-m']);
        $expense->update(['ends_on' => $this->lastDay($data['last_month'], $expense->spent_at)]);

        return redirect()->back()->with('success', 'Despesa terminada. Os meses anteriores não mudaram.');
    }

    public function destroy(Expense $expense)
    {
        $this->authorize('delete', $expense);

        $expense->delete();

        return redirect()->back()->with('success', 'Despesa removida com sucesso!');
    }

    /** Keeps the old version for the months before $from and starts the new one at its next charge. */
    private function changeFrom(Expense $expense, array $validated, Carbon $from): void
    {
        $next = $from->copy();

        // Stay on the same cycle: a quarterly bill must not move to another month
        for ($i = 0; $i < 12 && ! $expense->appliesInMonth($next); $i++) {
            $next->addMonth();
        }

        if (! $expense->appliesInMonth($next) || ($validated['ends_on'] && $next->gt($validated['ends_on']))) {
            throw ValidationException::withMessages(['last_month' => 'Esta despesa já não se repete a partir desse mês.']);
        }

        if ($next->isSameMonth($expense->spent_at)) {
            $expense->update($validated);

            return;
        }

        DB::transaction(function () use ($expense, $validated, $next) {
            $day = min($expense->spent_at->day, $next->daysInMonth);
            $expense->user->expenses()->create([...$validated, 'spent_at' => $next->copy()->day($day)]);
            $expense->update(['ends_on' => $next->copy()->subMonth()->endOfMonth()]);
        });
    }

    private function validated(Request $request, ?Expense $expense = null): array
    {
        $validated = $request->validate([
            'description' => 'required|string|max:255',
            'notes' => 'nullable|string|max:500',
            'payment_method' => 'nullable|in:dinheiro,mpesa,emola,mkesh,banco',
            'amount' => 'required|numeric|min:0.01',
            'category' => 'required|string|max:255',
            'bucket' => 'required|in:necessidades,desejos',
            'spent_at' => 'required|date',
            'is_recurring' => 'boolean',
            'frequency' => 'required_if:is_recurring,true|nullable|in:semanal,quinzenal,mensal,bimestral,trimestral,semestral,anual',
            'last_month' => 'nullable|date_format:Y-m',
        ]);

        $lastMonth = $validated['last_month'] ?? null;
        unset($validated['last_month']);

        if ($expense?->debt_id) {
            $validated['is_recurring'] = false;
            DebtController::ensureFits((float) $validated['amount'], $expense->debt, $expense->income, (float) $expense->amount);
        }

        $validated['is_recurring'] = $validated['is_recurring'] ?? false;
        $validated['ends_on'] = $validated['is_recurring'] && $lastMonth ? $this->lastDay($lastMonth, Carbon::parse($validated['spent_at'])) : null;

        if (! $validated['is_recurring']) {
            $validated['frequency'] = null;
        }

        return $validated;
    }

    private function lastDay(string $month, Carbon $start): Carbon
    {
        $end = Carbon::createFromFormat('!Y-m', $month)->endOfMonth()->startOfDay();

        if ($end->lt($start)) {
            throw ValidationException::withMessages(['last_month' => 'O último mês não pode ser anterior ao início.']);
        }

        return $end;
    }
}
