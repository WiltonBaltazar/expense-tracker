<?php

namespace App\Services;

use App\Models\Expense;
use App\Models\Loan;
use App\Models\User;
use App\Support\FinanceCatalog;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/** A calendar year as a table: income, grouped expenses, savings and balance per month. */
class AnnualSummaryService
{
    private const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

    public function __construct(
        private WalletService $wallet
    ) {}

    public function firstYear(User $user): int
    {
        $user->loadMissing(['incomes', 'expenses', 'savingsTransfers', 'loans.repayments']);

        return min(array_filter([
            $user->subscriptionStartMonth()->year,
            Carbon::now()->year,
            $user->incomes->min('received_at')?->year,
            $user->expenses->min('spent_at')?->year,
            $user->savingsTransfers->min('transferred_at')?->year,
            $user->loans->min('lent_at')?->year,
        ]));
    }

    public function forYear(User $user, int $year): array
    {
        $user->loadMissing(['incomes', 'expenses', 'savingsTransfers', 'loans.repayments']);

        $current = Carbon::now()->startOfMonth();
        $firstOpen = $user->subscriptionStartMonth();

        $months = collect(range(1, 12))->map(function (int $number) use ($year, $current, $firstOpen) {
            $date = Carbon::create($year, $number, 1);

            return [
                'key' => $date->format('Y-m'),
                'label' => self::MONTHS[$number - 1],
                'is_current' => $date->equalTo($current),
                'is_future' => $date->gt($current),
                // The dashboard does not open months before the subscription
                'can_open' => $date->lte($current) && $date->gte($firstOpen),
            ];
        });

        // Months still to come stay empty: recurring bills would otherwise look already paid
        $elapsed = $months->reject(fn ($m) => $m['is_future'])->pluck('key');

        $incomes = $this->rows(
            $elapsed,
            $user->incomes->filter(fn ($i) => $i->received_at !== null)->map(fn ($i) => [$i->received_at->format('Y-m'), $i->source, (float) $i->amount]),
            fn (string $source) => FinanceCatalog::sourceLabel($source)
        );

        $charges = $elapsed->flatMap(function (string $key) use ($user) {
            $month = Carbon::createFromFormat('!Y-m', $key);

            return $user->expenses
                ->filter(fn (Expense $e) => $e->appliesInMonth($month))
                ->map(fn (Expense $e) => [$key, $e->category, $e->amountInMonth(), $e->bucket]);
        });

        $categories = $this->rows($elapsed, $charges, fn (string $category) => FinanceCatalog::categoryLabel($category));

        $groups = collect(FinanceCatalog::groups())
            ->map(function (string $label, string $key) use ($categories) {
                $rows = $categories->filter(fn ($row) => FinanceCatalog::groupOf($row['key']) === $key)->values();

                return ['key' => $key, 'label' => $label, ...$this->sumRows($rows), 'rows' => $rows->all()];
            })
            ->filter(fn ($group) => $group['total'] > 0)
            ->values();

        $income = $this->sumRows($incomes);
        $expenses = $this->sumRows($categories);
        $savings = $this->sumRows($this->rows(
            $elapsed,
            $user->savingsTransfers->map(fn ($t) => [$t->transferred_at->format('Y-m'), 'poupanca', (float) $t->amount]),
            fn () => 'Poupança'
        ));

        // Net of what came back, so a month of repayments is negative
        $lent = $this->sumRows($this->rows(
            $elapsed,
            $user->loans->toBase()->flatMap(fn (Loan $l) => [
                [$l->lent_at->format('Y-m'), 'emprestado', (float) $l->amount],
                ...$l->repayments->map(fn ($r) => [$r->received_at->format('Y-m'), 'emprestado', -(float) $r->amount])->all(),
            ]),
            fn () => 'Emprestado'
        ));

        $balance = $this->subtract($income, $expenses);
        $carried = $this->wallet->carriedInto($user, Carbon::create($year, 1, 1));

        return [
            'year' => $year,
            'months' => $months->all(),
            'income' => [...$income, 'rows' => $incomes->all()],
            'groups' => $groups->all(),
            'expenses' => $expenses,
            'buckets' => $this->rows($elapsed, $charges->map(fn ($c) => [$c[0], $c[3], $c[2]]), fn (string $bucket) => ucfirst($bucket))->keyBy('key')->all(),
            'savings' => $savings,
            'balance' => $balance,
            'lent' => $lent,
            'carried' => $carried,
            'wallet' => $this->accumulated($carried, $elapsed->count(), $this->subtract($this->subtract($balance, $savings), $lent)),
        ];
    }

    /**
     * @param  Collection<int, string>  $elapsed  month keys to include
     * @param  Collection<int, array{0: string, 1: string, 2: float, 3?: string}>  $entries  month key, row key, amount
     */
    private function rows(Collection $elapsed, Collection $entries, callable $label): Collection
    {
        return collect($entries)
            ->filter(fn (array $entry) => $elapsed->contains($entry[0]))
            ->groupBy(fn (array $entry) => $entry[1])
            ->map(function (Collection $items, string $key) use ($label) {
                $values = array_fill(0, 12, 0.0);

                foreach ($items as [$month, , $amount]) {
                    $values[(int) substr($month, 5) - 1] += $amount;
                }

                return ['key' => $key, 'label' => $label($key), ...$this->totalled($values)];
            })
            ->sortByDesc('total')
            ->values();
    }

    private function sumRows(Collection $rows): array
    {
        $values = array_fill(0, 12, 0.0);

        foreach ($rows as $row) {
            foreach ($row['values'] as $i => $value) {
                $values[$i] += $value;
            }
        }

        return $this->totalled($values);
    }

    private function subtract(array $a, array $b): array
    {
        return $this->totalled(array_map(fn ($x, $y) => $x - $y, $a['values'], $b['values']));
    }

    /** Money in the wallet at the end of each elapsed month; the total is where the year stands. */
    private function accumulated(float $opening, int $elapsed, array $change): array
    {
        $values = array_fill(0, 12, 0.0);
        $money = $opening;

        for ($i = 0; $i < $elapsed; $i++) {
            $values[$i] = $money = round($money + $change['values'][$i], 2);
        }

        return ['values' => $values, 'total' => $money];
    }

    private function totalled(array $values): array
    {
        $values = array_map(fn ($v) => round($v, 2), $values);

        return ['values' => $values, 'total' => round(array_sum($values), 2)];
    }
}
