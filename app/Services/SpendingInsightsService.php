<?php

namespace App\Services;

use App\Models\Expense;
use App\Models\User;
use App\Support\FinanceCatalog;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Turns a user's records into plain-language answers: how the month is going,
 * where the money went, and which changes are worth making first.
 */
class SpendingInsightsService
{
    private const MONTHS = [
        1 => 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
        'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
    ];

    private const MAX_ACTIONS = 4;

    private const MAX_WINS = 3;

    /** Days of data needed before the spending pace says anything useful. */
    private const MIN_DAYS_FOR_PROJECTION = 7;

    public function __construct(
        private FinancialSplitterService $splitter,
        private WalletService $wallet
    ) {}

    public function forMonth(User $user, Carbon $month): array
    {
        $user->loadMissing(['incomes', 'expenses', 'goals', 'budgetLimits', 'savingsTransfers']);

        $isCurrent = $month->isSameMonth(Carbon::now());
        $expenses = $this->monthExpenses($user, $month);
        $previous = $this->previousPeriodExpenses($user, $month);
        $status = $this->splitter->getBucketStatus($user, $month);
        $base = $this->splitter->getTotalMonthlyIncome($user, $month);

        $spent = (float) $expenses->sum(fn (Expense $e) => $e->amountInMonth());
        $limit = $status['necessidades']['alocado'] + $status['desejos']['alocado'];
        $daysLeft = $isCurrent ? $month->daysInMonth - Carbon::now()->day + 1 : 0;

        $facts = [
            'is_current' => $isCurrent,
            'month_name' => self::MONTHS[$month->month],
            'days_left' => $daysLeft,
            'spent' => $spent,
            'income' => $this->splitter->getIncomeForMonth($user, $month),
            'base_income' => $base,
            'spending_limit' => round($limit, 2),
            'saved' => (float) $status['economia']['transferido'],
            'wallet' => $this->wallet->forMonth($user, $month),
            'projected' => $isCurrent ? $this->projectedSpending($expenses, $month) : null,
            'per_day' => $isCurrent && $base > 0 ? round(max(0, $limit - $spent) / $daysLeft, 2) : null,
        ];

        $categories = $this->categories($user, $expenses, $previous, $spent);

        return [
            ...$facts,
            'verdict' => $this->verdict($facts),
            'comparison_label' => $this->comparisonLabel($month),
            'categories' => $categories->values()->all(),
            'trend' => $this->trend($user, $month),
            'actions' => $this->actions($user, $facts, $status, $categories, $expenses),
            'wins' => $this->wins($facts, $status, $categories, (float) $previous->sum(fn (Expense $e) => $e->amountInMonth())),
        ];
    }

    /** Previous month's expenses, cut at today's day while the month is in progress. */
    public function previousPeriodExpenses(User $user, Carbon $month): Collection
    {
        $previousMonth = $month->copy()->startOfMonth()->subMonth();
        $expenses = $this->monthExpenses($user, $previousMonth);

        if (! $month->isSameMonth(Carbon::now())) {
            return $expenses;
        }

        $today = Carbon::now()->day;

        return $expenses
            ->filter(fn (Expense $e) => $e->is_recurring || $e->spent_at->day <= $today)
            ->values();
    }

    public function comparisonLabel(Carbon $month): string
    {
        $previousMonth = $month->copy()->startOfMonth()->subMonth();
        $name = self::MONTHS[$previousMonth->month];

        if (! $month->isSameMonth(Carbon::now())) {
            return $name;
        }

        $day = min(Carbon::now()->day, $previousMonth->daysInMonth);

        return $day === $previousMonth->daysInMonth ? $name : "{$name} até dia {$day}";
    }

    private function monthExpenses(User $user, Carbon $month): Collection
    {
        $user->loadMissing('expenses');

        return $user->expenses->filter(fn (Expense $e) => $e->appliesInMonth($month))->values();
    }

    /** Fixed costs count once; only day-to-day spending is extrapolated. */
    private function projectedSpending(Collection $expenses, Carbon $month): ?float
    {
        $today = Carbon::now();

        if ($today->day < self::MIN_DAYS_FOR_PROJECTION) {
            return null;
        }

        // A debt payment is not a daily habit, so it must not be multiplied over the month
        [$once, $oneTime] = $expenses->partition(fn (Expense $e) => $e->is_recurring || $e->debt_id !== null);
        $fixed = (float) $once->sum(fn (Expense $e) => $e->amountInMonth());
        $soFar = (float) $oneTime->filter(fn (Expense $e) => $e->spent_at->lte($today))->sum(fn (Expense $e) => $e->amountInMonth());

        return round($fixed + max((float) $oneTime->sum(fn (Expense $e) => $e->amountInMonth()), $soFar / $today->day * $month->daysInMonth), 2);
    }

    private function verdict(array $f): array
    {
        $month = $f['month_name'];
        $spent = $this->money($f['spent']);

        ['carried' => $carried, 'balance' => $balance] = $f['wallet'];

        if ($f['base_income'] <= 0 && $carried > 0) {
            return [
                'tone' => $balance < 0 ? 'bad' : 'neutral',
                'title' => match (true) {
                    $balance < 0 => 'Saiu mais dinheiro do que tinha',
                    $f['is_current'] => "Tem {$this->money($balance)} na carteira",
                    default => ucfirst($month)." fechou com {$this->money($balance)} na carteira",
                },
                'detail' => "Vieram {$this->money($carried)} dos meses anteriores e gastou {$spent}. ".($f['is_current']
                    ? 'Quando receber mais dinheiro, registe-o para somar à carteira.'
                    : 'Não houve rendimentos registados neste mês.'),
            ];
        }

        if ($f['base_income'] <= 0) {
            return [
                'tone' => 'neutral',
                'title' => 'Registe o seu rendimento para começar',
                'detail' => 'Com o rendimento registado, o FinTrack calcula quanto pode gastar por dia e quanto guardar.',
            ];
        }

        $limit = $this->money($f['spending_limit']);
        $over = $f['spent'] - $f['spending_limit'];

        if ($f['spent'] > $f['base_income']) {
            $covered = $f['spent'] <= $f['base_income'] + $carried;

            return [
                'tone' => $covered ? 'warn' : 'bad',
                'title' => $f['is_current'] ? 'Já gastou mais do que ganha num mês' : ucfirst($month).' custou mais do que o seu rendimento',
                'detail' => "Gastou {$spent} para um rendimento de {$this->money($f['base_income'])}. A diferença de {$this->money($f['spent'] - $f['base_income'])} ".($covered ? 'saiu do que sobrou dos meses anteriores.' : 'sai da poupança ou vira dívida.'),
            ];
        }

        if ($over > 0) {
            return [
                'tone' => 'bad',
                'title' => "Passou {$this->money($over)} do plano de {$month}",
                'detail' => "O plano era gastar até {$limit} e guardar o resto. Cada gasto extra reduz o que consegue poupar.",
            ];
        }

        if ($f['is_current']) {
            if ($f['spent'] <= 0) {
                return [
                    'tone' => 'neutral',
                    'title' => "Tem {$limit} para gastar em {$month}",
                    'detail' => 'Ainda não há despesas neste mês. Registe cada gasto para acompanhar o que resta.',
                ];
            }

            if ($f['projected'] !== null && $f['projected'] > $f['spending_limit']) {
                return [
                    'tone' => 'warn',
                    'title' => 'Neste ritmo, o dinheiro acaba antes do mês',
                    'detail' => "Gastou {$spent} e, sem abrandar, {$month} fecha em cerca de {$this->money($f['projected'])}. O plano é {$limit}.",
                ];
            }
        }

        return [
            'tone' => 'good',
            'title' => $f['is_current'] ? ucfirst($month).' está dentro do plano' : ucfirst($month).' ficou dentro do plano',
            'detail' => "Gastou {$spent} dos {$limit} que tinha para gastar.",
        ];
    }

    private function categories(User $user, Collection $expenses, Collection $previous, float $spent): Collection
    {
        $previousTotals = $previous->groupBy('category')->map(fn ($items) => (float) $items->sum(fn (Expense $e) => $e->amountInMonth()));
        $limits = $user->budgetLimits->keyBy('category');

        return $expenses->groupBy('category')
            ->map(function (Collection $items, string $category) use ($previousTotals, $limits, $spent) {
                $amount = (float) $items->sum(fn (Expense $e) => $e->amountInMonth());
                $before = $previousTotals->get($category);

                return [
                    'category' => $category,
                    'label' => FinanceCatalog::categoryLabel($category),
                    'amount' => $amount,
                    'wants_amount' => (float) $items->where('bucket', 'desejos')->sum(fn (Expense $e) => $e->amountInMonth()),
                    'pct' => $spent > 0 ? (int) round($amount / $spent * 100) : 0,
                    'previous' => $before,
                    'change' => $before === null ? null : round($amount - $before, 2),
                    'change_pct' => $before > 0 ? (int) round(($amount - $before) / $before * 100) : null,
                    'pays_debt' => $items->contains(fn (Expense $e) => $e->debt_id !== null),
                    'limit' => $limits->has($category) ? (float) $limits[$category]->monthly_limit : null,
                ];
            })
            ->sortByDesc('amount');
    }

    private function trend(User $user, Carbon $month): array
    {
        $first = $month->copy()->startOfMonth()->subMonths(5)->max($user->subscriptionStartMonth());
        $points = [];

        for ($cursor = $first->copy(); $cursor->lte($month); $cursor->addMonth()) {
            $points[] = [
                'month' => $cursor->format('Y-m'),
                'label' => mb_substr(self::MONTHS[$cursor->month], 0, 3),
                'income' => (float) $user->incomes->filter(fn ($i) => $i->received_at->isSameMonth($cursor))->sum('amount'),
                'spent' => (float) $this->monthExpenses($user, $cursor)->sum(fn (Expense $e) => $e->amountInMonth()),
            ];
        }

        return $points;
    }

    private function actions(User $user, array $f, array $status, Collection $categories, Collection $expenses): array
    {
        if ($f['base_income'] <= 0 && $f['wallet']['carried'] > 0) {
            return []; // Living off earlier months: there is no plan to measure against
        }

        if ($f['base_income'] <= 0) {
            return [[
                'id' => 'add-income', 'type' => 'income', 'impact' => 0,
                'title' => 'Registe quanto ganha',
                'detail' => 'Sem o rendimento não é possível dizer se está a gastar demais.',
                'label' => 'Registar rendimento',
            ]];
        }

        $actions = collect();
        $noise = $f['base_income'] * 0.02; // below 2% of income a change is not worth attention

        // Categories already past, or close to, a limit the user chose
        foreach ($categories->whereNotNull('limit') as $c) {
            $gap = $c['amount'] - $c['limit'];

            if ($gap > 0) {
                $actions->push([
                    'id' => 'limit-over-'.$c['category'], 'type' => 'expenses', 'category' => $c['category'], 'impact' => $gap,
                    'title' => "{$c['label']} passou o limite em {$this->money($gap)}",
                    'detail' => $f['is_current']
                        ? "Definiu {$this->money($c['limit'])} e gastou {$this->money($c['amount'])}. Evite novos gastos aqui até ao fim do mês."
                        : "Definiu {$this->money($c['limit'])} e gastou {$this->money($c['amount'])}. Reveja o que pesou mais, ou ajuste o limite.",
                    'label' => 'Ver despesas',
                ]);
            } elseif ($f['is_current'] && $c['amount'] >= $c['limit'] * 0.8) {
                $actions->push([
                    'id' => 'limit-near-'.$c['category'], 'type' => 'expenses', 'category' => $c['category'], 'impact' => $noise,
                    'title' => "Restam {$this->money(-$gap)} em {$c['label']}",
                    'detail' => "Já usou {$this->money($c['amount'])} do limite de {$this->money($c['limit'])}.",
                    'label' => 'Ver despesas',
                ]);
            }
        }

        // Categories without a limit that grew: holding them at the old level is the fix.
        // Paying more of a debt is progress, not a leak.
        $rising = $categories->filter(fn ($c) => $c['limit'] === null
            && ! $c['pays_debt']
            && ($c['change_pct'] ?? 0) >= 20
            && $c['change'] >= $noise
        )->sortByDesc('change');

        foreach ($rising->take(2) as $c) {
            // While the month runs the old level may already be spent, so offer the old level for tracking onwards
            $target = (int) max(50, ceil($c['previous'] / 50) * 50);
            $actions->push([
                'id' => 'rising-'.$c['category'], 'type' => 'limit', 'category' => $c['category'],
                'amount' => $target, 'impact' => $c['change'],
                'title' => "{$c['label']} subiu {$this->money($c['change'])}",
                'detail' => "Foram {$this->money($c['amount'])}, contra {$this->money($c['previous'])} no período anterior. Com um limite mensal, o FinTrack mostra quando está a chegar lá.",
                'label' => "Limitar a {$this->money($target)}",
            ]);
        }

        $wantsOver = -$status['desejos']['restante'];
        if ($wantsOver > 0) {
            $top = $categories->where('wants_amount', '>', 0)->sortByDesc('wants_amount')->take(2)->pluck('label')->implode(' e ');
            $actions->push([
                'id' => 'wants-over', 'type' => 'expenses', 'bucket' => 'desejos', 'impact' => $wantsOver,
                'title' => "Desejos passaram {$this->money($wantsOver)} do plano",
                'detail' => "O que mais pesou: {$top}. ".($f['is_current']
                    ? 'São os gastos mais fáceis de adiar para o próximo mês.'
                    : 'São os gastos mais fáceis de cortar primeiro.'),
                'label' => 'Ver desejos',
            ]);
        }

        $needsOver = -$status['necessidades']['restante'];
        if ($needsOver > 0) {
            $share = (int) round($status['necessidades']['gasto'] / $f['base_income'] * 100);
            $fixed = (float) $expenses->where('bucket', 'necessidades')->where('is_recurring', true)->sum(fn (Expense $e) => $e->amountInMonth());
            $actions->push([
                'id' => 'needs-over', 'type' => 'settings', 'impact' => $needsOver,
                'title' => "Necessidades levam {$share}% do seu rendimento",
                'detail' => ($fixed > 0 ? "Destas, {$this->money($fixed)} são contas fixas: renegociar uma delas alivia todos os meses. " : '')
                    .'Se não der para reduzir, ajuste o plano à sua realidade.',
                'label' => 'Ajustar plano',
            ]);
        }

        if ($f['is_current']) {
            $missing = (float) $status['economia']['restante'];
            $free = $f['base_income'] - $f['spent'] - $f['saved'] + $f['wallet']['carried'] - $f['wallet']['lent'] + $f['wallet']['repaid'];
            $possible = floor(min($missing, $free));

            if ($possible >= max(1, $noise)) {
                $actions->push([
                    'id' => 'save', 'type' => 'savings', 'amount' => $possible, 'impact' => $possible,
                    'title' => "Guarde {$this->money($possible)} agora",
                    'detail' => $possible < floor($missing)
                        ? "É o que lhe sobra. O plano pedia mais {$this->money($missing)}, mas parte já foi gasta."
                        : "Completa a poupança prevista de {$this->money($status['economia']['alocado'])}. Guardar antes de gastar é o que mais ajuda.",
                    'label' => 'Registar poupança',
                ]);
            }

            $this->pushGoalAction($actions, $user, (float) $status['economia']['alocado'], $noise);
        }

        // Fixed wants look small monthly; the yearly figure is what informs the choice
        $fixedWants = $expenses->where('bucket', 'desejos')->where('is_recurring', true);
        $yearly = $fixedWants->sum(fn (Expense $e) => $e->monthlyAmount()) * 12;
        if ($yearly > 0) {
            $names = $fixedWants->sortByDesc(fn (Expense $e) => $e->monthlyAmount())->take(3)->pluck('description')->implode(', ');
            $actions->push([
                'id' => 'fixed-wants', 'type' => 'expenses', 'bucket' => 'desejos', 'impact' => $yearly / 12,
                'title' => "Assinaturas e fixos custam {$this->money($yearly)} por ano",
                'detail' => "{$names}. Cancele o que não usou no último mês.",
                'label' => 'Rever',
            ]);
        }

        return $actions->sortByDesc('impact')->take(self::MAX_ACTIONS)->values()->all();
    }

    private function pushGoalAction(Collection $actions, User $user, float $plannedSavings, float $impact): void
    {
        $now = Carbon::now();
        $goals = $user->goals->filter(fn ($g) => ! $g->completed && $g->deadline?->isFuture() && $g->remainingAmount() > 0);
        $needed = $goals->sum(fn ($g) => $g->remainingAmount() / max(1, ceil($now->diffInMonths($g->deadline))));

        if ($goals->isEmpty() || $needed <= $plannedSavings) {
            return;
        }

        $actions->push([
            'id' => 'goals-gap', 'type' => 'goals', 'impact' => $impact, // long-term: ranks below this month's overspending
            'title' => 'As metas pedem mais do que poupa',
            'detail' => "Para cumprir os prazos precisa de {$this->money($needed)} por mês; o plano guarda {$this->money($plannedSavings)}. Adie um prazo ou concentre-se numa meta de cada vez.",
            'label' => 'Rever metas',
        ]);
    }

    private function wins(array $f, array $status, Collection $categories, float $previousSpent): array
    {
        if ($f['base_income'] <= 0 || $f['spent'] <= 0) {
            return [];
        }

        $wins = [];
        $noise = $f['base_income'] * 0.02;

        if ($status['economia']['alocado'] > 0 && $status['economia']['restante'] <= 0) {
            $wins[] = "Poupança do mês completa: {$this->money($f['saved'])} guardados.";
        }

        if ($previousSpent - $f['spent'] >= $noise) {
            $wins[] = "Gastou {$this->money($previousSpent - $f['spent'])} a menos do que no período anterior.";
        }

        foreach ($categories->filter(fn ($c) => ($c['change_pct'] ?? 0) <= -15 && -$c['change'] >= $noise)->sortBy('change')->take(2) as $c) {
            $wins[] = "{$c['label']} desceu {$this->money(-$c['change'])}.";
        }

        // Mid-month, "within budget" is only good news once most of the month has passed
        if (! $f['is_current'] || $f['days_left'] <= 10) {
            foreach (['necessidades' => 'Necessidades', 'desejos' => 'Desejos'] as $key => $label) {
                if ($status[$key]['gasto'] > 0 && $status[$key]['restante'] >= 0) {
                    $wins[] = "{$label} dentro do plano, com {$this->money($status[$key]['restante'])} de folga.";
                }
            }
        }

        return array_slice($wins, 0, self::MAX_WINS);
    }

    private function money(float $value): string
    {
        return number_format($value, 0, ',', '.').' MT';
    }
}
