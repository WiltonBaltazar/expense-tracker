<?php

namespace App\Http\Controllers;

use App\Models\Loan;
use App\Models\LoanRepayment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Money lent to other people. It is listed on the debts page. */
class LoanController extends Controller
{
    public function store(Request $request)
    {
        $request->user()->loans()->create($this->validated($request));

        return redirect()->back()->with('success', 'Empréstimo registrado. O valor saiu da carteira.');
    }

    public function update(Request $request, Loan $loan)
    {
        $this->authorize('update', $loan);

        $loan->update($this->validated($request, $loan));

        return redirect()->back()->with('success', 'Empréstimo atualizado.');
    }

    public function destroy(Loan $loan)
    {
        $this->authorize('delete', $loan);

        $loan->delete();

        return redirect()->back()->with('success', 'Empréstimo apagado.');
    }

    public function repay(Request $request, Loan $loan)
    {
        $this->authorize('update', $loan);

        $data = $request->validate([
            'amount' => 'required|numeric|min:0.01|max:999999999',
            'received_at' => ['required', 'date', 'after_or_equal:'.$loan->lent_at->format('Y-m-d'), 'before_or_equal:'.$this->latestDate()],
        ], [
            'amount.required' => 'Escreva quanto recebeu.',
            'amount.min' => 'O valor tem de ser maior do que zero.',
            'received_at.after_or_equal' => 'A data não pode ser anterior ao empréstimo.',
            'received_at.before_or_equal' => 'Escolha a data em que recebeu, até hoje.',
        ]);

        $left = DB::transaction(function () use ($loan, $data) {
            // Locked so that two repayments sent at once cannot both pass the check
            $loan = Loan::query()->lockForUpdate()->findOrFail($loan->id);

            if (round((float) $data['amount'], 2) > ($owed = $loan->remainingAmount())) {
                throw ValidationException::withMessages(['amount' => 'Só faltam '.self::money($owed).' deste empréstimo.']);
            }

            $loan->repayments()->create($data);

            return $loan->load('repayments')->remainingAmount();
        });

        return redirect()->back()->with('success', $left > 0 ? 'Devolução registrada. O valor voltou à carteira.' : 'Devolução registrada. Este empréstimo está pago.');
    }

    public function destroyRepayment(Loan $loan, LoanRepayment $repayment)
    {
        $this->authorize('update', $loan);

        $repayment->delete();

        return redirect()->back()->with('success', 'Devolução removida.');
    }

    private function validated(Request $request, ?Loan $loan = null): array
    {
        $repaid = $loan?->repaidAmount() ?? 0;
        $firstRepayment = $loan?->repayments->min('received_at');

        return $request->validate([
            'name' => 'required|string|max:120',
            'amount' => 'required|numeric|max:999999999|min:'.max(0.01, $repaid),
            'lent_at' => 'required|date|before_or_equal:'.($firstRepayment?->format('Y-m-d') ?? $this->latestDate()),
            'due_at' => 'nullable|date|after_or_equal:lent_at',
        ], [
            'name.required' => 'Diga a quem emprestou.',
            'amount.required' => 'Escreva quanto emprestou.',
            'amount.min' => $repaid > 0 ? 'Já recebeu '.self::money($repaid).': o total não pode ser menor.' : 'O valor tem de ser maior do que zero.',
            'lent_at.before_or_equal' => $firstRepayment ? 'A data não pode ser posterior à primeira devolução.' : 'Escolha a data em que emprestou, até hoje.',
            'due_at.after_or_equal' => 'O prazo não pode ser anterior ao empréstimo.',
        ]);
    }

    /** A day of slack: the server clock runs behind Mozambique's. */
    private function latestDate(): string
    {
        return Carbon::now()->addDay()->format('Y-m-d');
    }

    private static function money(float $value): string
    {
        return number_format($value, fmod($value, 1.0) === 0.0 ? 0 : 2, ',', '.').' MT';
    }
}
