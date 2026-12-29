import { FieldError, Sheet, card, date, field, filled, focus, label, money, quiet, tinted, today } from '@/Components/Debts/ui';
import Modal from '@/Components/Modal';
import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const signed = (v) => money(v).replace('-', '−');

/** `balance` is what the wallet holds today; without it the form skips the preview of what is left. */
export function LoanForm({ loan, balance, onClose }) {
    const { data, setData, post, put, processing, errors } = useForm({
        name: loan?.name ?? '', amount: loan?.amount ?? '', lent_at: loan?.lent_at ?? today(), due_at: loan?.due_at ?? '',
    });
    const after = balance - (Number(data.amount) || 0);

    function submit(e) {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };
        loan ? put(route('loans.update', loan.id), options) : post(route('loans.store'), options);
    }

    return (
        <Sheet title={loan ? 'Editar empréstimo' : 'Emprestar dinheiro'} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="loan-name" className={label}>A quem emprestou</label>
                    <input id="loan-name" type="text" required maxLength={120} value={data.name} onChange={(e) => setData('name', e.target.value)} aria-describedby="loan-name-error" className={field} />
                    <FieldError id="loan-name-error">{errors.name}</FieldError>
                </div>
                <div>
                    <label htmlFor="loan-amount" className={label}>Quanto emprestou (MT)</label>
                    <input id="loan-amount" type="number" inputMode="decimal" min="0.01" step="0.01" required value={data.amount} onChange={(e) => setData('amount', e.target.value)} aria-describedby="loan-amount-hint loan-amount-error" className={field} />
                    {!loan && balance !== undefined && Number(data.amount) > 0 && (
                        <p id="loan-amount-hint" aria-live="polite" className={`text-[13px] mt-1 tabular-nums ${after < 0 ? 'text-red-700' : 'text-gray-600'}`}>Ficam {signed(after)} na carteira.</p>
                    )}
                    <FieldError id="loan-amount-error">{errors.amount}</FieldError>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="loan-date" className={label}>Quando emprestou</label>
                        <input id="loan-date" type="date" required max={today()} value={data.lent_at} onChange={(e) => setData('lent_at', e.target.value)} aria-describedby="loan-date-error" className={field} />
                        <FieldError id="loan-date-error">{errors.lent_at}</FieldError>
                    </div>
                    <div>
                        <label htmlFor="loan-due" className={label}>Devolve até (opcional)</label>
                        <input id="loan-due" type="date" min={data.lent_at} value={data.due_at} onChange={(e) => setData('due_at', e.target.value)} aria-describedby="loan-due-error" className={field} />
                        <FieldError id="loan-due-error">{errors.due_at}</FieldError>
                    </div>
                </div>
                <button type="submit" disabled={processing} className={`${filled} w-full`}>{processing ? 'A guardar...' : loan ? 'Guardar alterações' : 'Registar empréstimo'}</button>
                <p className="text-[13px] text-gray-600">O valor sai da carteira, mas não conta como despesa.</p>
            </form>
        </Sheet>
    );
}

function RepaymentForm({ loan, onClose }) {
    const { data, setData, post, processing, errors } = useForm({ amount: loan.remaining, received_at: today() });

    function submit(e) {
        e.preventDefault();
        post(route('loans.repay', loan.id), { preserveScroll: true, onSuccess: onClose });
    }

    return (
        <Sheet title={`Devolução de ${loan.name}`} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="repay-amount" className={label}>Quanto recebeu (MT)</label>
                    <input id="repay-amount" type="number" inputMode="decimal" min="0.01" max={loan.remaining} step="0.01" required value={data.amount} onChange={(e) => setData('amount', e.target.value)} aria-describedby="repay-amount-hint repay-amount-error" className={`${field} !text-[20px] font-semibold tabular-nums`} />
                    <p id="repay-amount-hint" className="text-[13px] text-gray-600 mt-1">Faltam {money(loan.remaining)}. Pode registar só uma parte.</p>
                    <FieldError id="repay-amount-error">{errors.amount}</FieldError>
                </div>
                <div>
                    <label htmlFor="repay-date" className={label}>Data</label>
                    <input id="repay-date" type="date" required min={loan.lent_at} max={today()} value={data.received_at} onChange={(e) => setData('received_at', e.target.value)} aria-describedby="repay-date-error" className={field} />
                    <FieldError id="repay-date-error">{errors.received_at}</FieldError>
                </div>
                <button type="submit" disabled={processing} className={`${filled} w-full`}>{processing ? 'A guardar...' : 'Registar devolução'}</button>
                <p className="text-[13px] text-gray-600">O valor volta à carteira, mas não conta como rendimento.</p>
            </form>
        </Sheet>
    );
}

function LoanItem({ loan, onRepay, onEdit }) {
    const settled = loan.remaining <= 0;
    const late = !settled && loan.due_at && loan.due_at < today();

    function remove() {
        if (confirm(`Apagar o empréstimo a "${loan.name}"? A carteira fica como se ele nunca tivesse existido.`)) {
            router.delete(route('loans.destroy', loan.id), { preserveScroll: true });
        }
    }

    function removeRepayment(r) {
        if (confirm(`Remover a devolução de ${money(r.amount)}? O valor sai da carteira e volta ao empréstimo.`)) {
            router.delete(route('loans.repayments.destroy', [loan.id, r.id]), { preserveScroll: true });
        }
    }

    return (
        <li className="border-t border-gray-100 px-5 sm:px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                    <h4 className="text-[15px] font-bold text-gray-900 break-words">{loan.name}</h4>
                    <p className="text-[14px] text-gray-900 tabular-nums">
                        {settled ? `Devolveu tudo, ${money(loan.amount)}` : loan.repaid > 0 ? `Falta ${money(loan.remaining)} de ${money(loan.amount)}` : `Deve-lhe ${money(loan.remaining)}`}
                    </p>
                    <p className="text-[13px] text-gray-600">
                        Emprestado em {date(loan.lent_at)}
                        {!settled && loan.due_at && <span className={late ? 'text-red-700 font-semibold' : ''}>{late ? `, o prazo acabou em ${date(loan.due_at)}` : `, devolve até ${date(loan.due_at)}`}</span>}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-1 w-full sm:w-auto">
                    {!settled && <button type="button" onClick={onRepay} aria-label={`Registar devolução de ${loan.name}`} className={`${tinted} w-full sm:w-auto sm:mr-2`}>Registar devolução</button>}
                    <button type="button" onClick={onEdit} aria-label={`Editar empréstimo a ${loan.name}`} className={`${quiet} text-brand-800`}>Editar</button>
                    <button type="button" onClick={remove} aria-label={`Apagar empréstimo a ${loan.name}`} className={`${quiet} text-red-700`}>Apagar</button>
                </div>
            </div>
            {loan.repayments.length > 0 && (
                <details>
                    <summary className={`min-h-[40px] inline-flex items-center text-[13px] font-semibold text-brand-800 cursor-pointer hover:underline ${focus}`}>
                        {loan.repayments.length === 1 ? 'Ver 1 devolução' : `Ver ${loan.repayments.length} devoluções`}
                    </summary>
                    <ul>
                        {loan.repayments.map((r) => (
                            <li key={r.id} className="flex items-center justify-between gap-4 text-[14px]">
                                <span className="tabular-nums text-gray-700"><span className="font-semibold text-gray-900">{money(r.amount)}</span> em {date(r.received_at)}</span>
                                <button type="button" onClick={() => removeRepayment(r)} aria-label={`Remover devolução de ${money(r.amount)}, ${date(r.received_at)}`} className={`${quiet} text-red-700`}>Remover</button>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </li>
    );
}

/** Money lent to other people: who still owes, and what came back. */
export default function Loans({ loans, balance }) {
    const [form, setForm] = useState(null); // { type: 'loan' | 'repay', loan? }
    // Kept while the dialog closes, so its content does not vanish mid-transition
    const [visible, setVisible] = useState(false);
    const show = (next) => { setForm(next); setVisible(true); };
    const close = () => setVisible(false);

    const owed = loans.reduce((sum, l) => sum + l.remaining, 0);
    const sorted = [...loans].sort((a, b) => (a.remaining <= 0) - (b.remaining <= 0));

    return (
        <section aria-labelledby="loans-title" className={card}>
            <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                    <h3 id="loans-title" className="text-[17px] font-bold text-gray-900">Dinheiro que emprestou</h3>
                    <p className="text-[14px] text-gray-600 mt-0.5 tabular-nums">
                        {loans.length === 0 ? 'Registe quem lhe deve e o que já devolveu.' : owed > 0 ? `Tem ${money(owed)} a receber.` : 'Já recebeu tudo de volta.'}
                    </p>
                </div>
                <button type="button" onClick={() => show({ type: 'loan' })} className={tinted}>Emprestar dinheiro</button>
            </div>
            {loans.length > 0 && (
                <ul>
                    {sorted.map((l) => <LoanItem key={l.id} loan={l} onRepay={() => show({ type: 'repay', loan: l })} onEdit={() => show({ type: 'loan', loan: l })} />)}
                </ul>
            )}
            <Modal show={visible} onClose={close} maxWidth="md">
                {form?.type === 'loan' && <LoanForm loan={form.loan} balance={balance} onClose={close} />}
                {form?.type === 'repay' && <RepaymentForm loan={form.loan} onClose={close} />}
            </Modal>
        </section>
    );
}
