<?php

namespace App\Http\Controllers;

use App\Models\Debt;
use App\Models\Expense;
use App\Models\Income;
use App\Models\Loan;
use App\Models\LoanRepayment;
use App\Models\User;
use App\Services\WalletService;
use App\Support\FinanceCatalog;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class DebtController extends Controller
{
    private const CATEGORY = 'Emprestimos';

    /** Older incomes are long spent; offering them would only clutter the list. */
    private const INCOME_MONTHS = 6;

    public function index(Request $request, WalletService $wallet)
    {
        $user = $request->user();
        $now = Carbon::now();

        return Inertia::render('Debts/Index', [
            'debts' => $user->debts()->with('payments.income')->latest('id')->get()->map(fn (Debt $d) => [
                'id' => $d->id,
                'name' => $d->name,
                'total' => (float) $d->total_amount,
                'paid' => $d->paidAmount(),
                'remaining' => $d->remainingAmount(),
                'monthly' => $d->monthly_payment === null ? null : (float) $d->monthly_payment,
                'paid_this_month' => $d->isPaidThisMonth(),
                'payments' => $d->payments->sortByDesc(fn (Expense $e) => [$e->spent_at, $e->id])->map(fn (Expense $e) => [
                    'id' => $e->id,
                    'amount' => (float) $e->amount,
                    'paid_at' => $e->spent_at->format('Y-m-d'),
                    'payment_method' => $e->payment_method,
                    'income' => $e->income ? $this->incomeName($e->income) : null,
                ])->values()->all(),
            ])->all(),
            'incomes' => $this->incomes($user, $now),
            'loans' => $this->loans($user),
            'month' => ['key' => $now->format('Y-m'), ...$wallet->forMonth($user, $now)],
        ]);
    }

    public function store(Request $request)
    {
        $request->user()->debts()->create($this->validated($request));

        return redirect()->back()->with('success', 'Dívida registada.');
    }

    public function update(Request $request, Debt $debt)
    {
        $this->authorize('update', $debt);

        $debt->update($this->validated($request, $debt->paidAmount()));

        return redirect()->back()->with('success', 'Dívida atualizada.');
    }

    public function destroy(Debt $debt)
    {
        $this->authorize('delete', $debt);

        DB::transaction(function () use ($debt) {
            $debt->payments()->update(['debt_id' => null]);
            $debt->delete();
        });

        return redirect()->back()->with('success', 'Dívida apagada. Os pagamentos continuam nas despesas.');
    }

    public function pay(Request $request, Debt $debt)
    {
        $this->authorize('update', $debt);

        $data = $request->validate([
            'amount' => 'required|numeric|min:0.01|max:999999999',
            // A day of slack: the server clock runs behind Mozambique's
            'paid_at' => 'required|date|before_or_equal:'.Carbon::now()->addDay()->format('Y-m-d'),
            'payment_method' => 'nullable|in:dinheiro,mpesa,emola,mkesh,banco',
            'income_id' => ['nullable', 'integer', Rule::exists('incomes', 'id')->where('user_id', $request->user()->id)],
        ], [
            'amount.required' => 'Escreva quanto pagou.',
            'amount.min' => 'O pagamento tem de ser maior do que zero.',
            'paid_at.before_or_equal' => 'Escolha a data em que pagou, até hoje.',
        ]);

        $left = DB::transaction(function () use ($request, $debt, $data) {
            // Locked so that two payments sent at once cannot both pass the checks
            $debt = Debt::query()->lockForUpdate()->findOrFail($debt->id);
            $income = $data['income_id'] ?? null ? Income::query()->lockForUpdate()->find($data['income_id']) : null;
            self::ensureFits((float) $data['amount'], $debt, $income);

            $payment = $request->user()->expenses()->make([
                'description' => mb_substr("Pagamento: {$debt->name}", 0, 255),
                'amount' => $data['amount'],
                'category' => self::CATEGORY,
                'bucket' => 'necessidades',
                'spent_at' => $data['paid_at'],
                'payment_method' => $data['payment_method'] ?? null,
                'is_recurring' => false,
            ]);
            $payment->debt()->associate($debt);
            $payment->income()->associate($income);
            $payment->save();

            return $debt->load('payments')->remainingAmount();
        });

        return redirect()->back()->with('success', $left > 0 ? 'Pagamento registado.' : 'Pagamento registado. Esta dívida está paga.');
    }

    public function destroyPayment(Debt $debt, Expense $payment)
    {
        $this->authorize('update', $debt);

        $payment->delete();

        return redirect()->back()->with('success', 'Pagamento removido. O valor voltou à dívida e ao rendimento.');
    }

    /** A payment can exceed neither the debt nor the income it comes from. */
    public static function ensureFits(float $amount, Debt $debt, ?Income $income, float $already = 0): void
    {
        $owed = round($debt->remainingAmount() + $already, 2);

        if (round($amount, 2) > $owed) {
            throw ValidationException::withMessages(['amount' => 'Só faltam '.self::money($owed).' para acabar esta dívida.']);
        }

        if ($income && round($amount, 2) > ($left = round($income->leftAfterDebts() + $already, 2))) {
            throw ValidationException::withMessages(['amount' => 'Deste rendimento só restam '.self::money($left).'. Escolha outro ou pague menos.']);
        }
    }

    private function validated(Request $request, float $paid = 0): array
    {
        return $request->validate([
            'name' => 'required|string|max:120',
            'total_amount' => 'required|numeric|max:999999999|min:'.max(0.01, $paid),
            'monthly_payment' => 'nullable|numeric|min:0.01|max:999999999',
        ], [
            'name.required' => 'Diga a quem deve ou o que está a pagar.',
            'total_amount.required' => 'Escreva quanto deve.',
            'total_amount.min' => $paid > 0 ? 'Já pagou '.self::money($paid).': o total não pode ser menor.' : 'O valor tem de ser maior do que zero.',
            'monthly_payment.min' => 'O valor mensal tem de ser maior do que zero.',
        ]);
    }

    private function loans(User $user): array
    {
        return $user->loans()->with('repayments')->latest('lent_at')->latest('id')->get()->map(fn (Loan $l) => [
            'id' => $l->id,
            'name' => $l->name,
            'amount' => (float) $l->amount,
            'repaid' => $l->repaidAmount(),
            'remaining' => $l->remainingAmount(),
            'lent_at' => $l->lent_at->format('Y-m-d'),
            'due_at' => $l->due_at?->format('Y-m-d'),
            'repayments' => $l->repayments->sortByDesc(fn (LoanRepayment $r) => [$r->received_at, $r->id])->map(fn (LoanRepayment $r) => [
                'id' => $r->id,
                'amount' => (float) $r->amount,
                'received_at' => $r->received_at->format('Y-m-d'),
            ])->values()->all(),
        ])->all();
    }

    private function incomes(User $user, Carbon $now): array
    {
        return $user->incomes()->with('debtPayments')
            ->where('received_at', '>=', $now->copy()->startOfMonth()->subMonths(self::INCOME_MONTHS - 1))
            ->latest('received_at')->latest('id')->get()
            ->map(fn (Income $i) => [
                'id' => $i->id,
                'name' => $this->incomeName($i),
                'received_at' => $i->received_at->format('Y-m-d'),
                'left' => $i->leftAfterDebts(),
            ])
            ->filter(fn (array $i) => $i['left'] > 0)->values()->all();
    }

    private function incomeName(Income $income): string
    {
        return $income->description ?: FinanceCatalog::sourceLabel($income->source);
    }

    private static function money(float $value): string
    {
        return number_format($value, fmod($value, 1.0) === 0.0 ? 0 : 2, ',', '.').' MT';
    }
}
