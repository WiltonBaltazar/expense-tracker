<?php

namespace App\Services;

use App\Models\Expense;
use App\Models\User;
use Carbon\Carbon;

/**
 * The money the user really has. Whatever a month leaves unused opens the next one,
 * and overspending is carried too. Always worked out from the records, never stored,
 * so correcting an old record corrects every month after it.
 */
class WalletService
{
    public function __construct(
        private FinancialSplitterService $splitter
    ) {}

    /** @return array{carried: float, income: float, spent: float, saved: float, lent: float, repaid: float, balance: float} */
    public function forMonth(User $user, Carbon $month): array
    {
        $range = [$month->copy()->startOfMonth(), $month->copy()->endOfMonth()];

        $wallet = [
            'carried' => $this->carriedInto($user, $month),
            'income' => round((float) $this->splitter->getIncomeForMonth($user, $month), 2),
            'spent' => round((float) $this->splitter->getMonthlyExpensesByBucket($user, $month)['total'], 2),
            'saved' => round($this->splitter->getSavingsTransferredForMonth($user, $month), 2),
            'lent' => round((float) $user->loans()->whereBetween('lent_at', $range)->sum('amount'), 2),
            'repaid' => round((float) $user->loanRepayments()->whereBetween('received_at', $range)->sum('loan_repayments.amount'), 2),
        ];

        $balance = $wallet['carried'] + $wallet['income'] - $wallet['spent'] - $wallet['saved'] - $wallet['lent'] + $wallet['repaid'];

        return [...$wallet, 'balance' => round($balance, 2)];
    }

    /** What all earlier months left over. */
    public function carriedInto(User $user, Carbon $month): float
    {
        $start = $month->copy()->startOfMonth();

        $in = (float) $user->incomes()->where('received_at', '<', $start)->sum('amount')
            + (float) $user->loanRepayments()->where('received_at', '<', $start)->sum('loan_repayments.amount');

        $out = (float) $user->expenses()->where('is_recurring', false)->where('spent_at', '<', $start)->sum('amount')
            + (float) $user->savingsTransfers()->where('transferred_at', '<', $start)->sum('amount')
            + (float) $user->loans()->where('lent_at', '<', $start)->sum('amount')
            + $user->expenses()->where('is_recurring', true)->where('spent_at', '<', $start)->get()
                ->sum(fn (Expense $e) => $this->chargedBefore($e, $start));

        return round($in - $out, 2);
    }

    private function chargedBefore(Expense $expense, Carbon $start): float
    {
        $times = 0;

        for ($month = $expense->spent_at->copy()->startOfMonth(); $month->lt($start); $month->addMonth()) {
            $times += $expense->appliesInMonth($month) ? 1 : 0;
        }

        return $times * $expense->amountInMonth();
    }
}
