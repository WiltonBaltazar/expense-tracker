import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import FlashToast from '@/Components/FlashToast';
import Modal from '@/Components/Modal';
import PayoffCalculator from '@/Components/Debts/PayoffCalculator';
import { firstPayment, monthYear, payoff } from '@/lib/debt';
import { fmtShort } from '@/lib/money';
import { DialogTitle } from '@headlessui/react';
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const PAYMENT_LABELS = { dinheiro: 'Dinheiro', mpesa: 'M-Pesa', emola: 'e-Mola', mkesh: 'mKesh', banco: 'Banco' };

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700';
const card = 'bg-white rounded-xl border border-black/7 shadow-sm';
const label = 'block text-[13px] font-semibold text-gray-700 mb-1.5';
const field = 'w-full min-h-[44px] px-3 py-2 rounded-lg bg-gray-50 border border-black/10 text-[14px] text-gray-900 focus:border-brand-700 focus:ring-2 focus:ring-brand-500/20 focus:bg-white';
const filled = `inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-brand-800 text-white text-[14px] font-semibold hover:bg-brand-900 disabled:opacity-50 transition-colors ${focus}`;
const tinted = `inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-brand-50 text-brand-800 text-[14px] font-semibold hover:bg-brand-100 disabled:opacity-50 transition-colors ${focus}`;
const quiet = `min-h-[44px] px-2 rounded text-[13px] font-semibold hover:underline ${focus}`;

const money = (v) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 }) + ' MT';
const date = (iso) => iso.split('-').reverse().join('/');
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function FieldError({ id, children }) {
    return children ? <p id={id} role="alert" className="text-[13px] text-red-600 mt-1">{children}</p> : null;
}

function Sheet({ title, onClose, children }) {
    return (
        <div className="bg-white rounded-2xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
                <DialogTitle className="text-[18px] font-bold text-gray-900 break-words min-w-0">{title}</DialogTitle>
                <button type="button" onClick={onClose} aria-label="Fechar" className={`-m-2 w-11 h-11 flex-none flex items-center justify-center rounded text-gray-500 hover:text-gray-900 ${focus}`}>
                    <svg aria-hidden="true" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            {children}
        </div>
    );
}

function DebtForm({ debt, onClose }) {
    const { data, setData, post, put, processing, errors } = useForm({
        name: debt?.name ?? '', total_amount: debt?.total ?? '', monthly_payment: debt?.monthly ?? '',
    });

    function submit(e) {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };
        debt ? put(route('debts.update', debt.id), options) : post(route('debts.store'), options);
    }

    return (
        <Sheet title={debt ? 'Editar dívida' : 'Nova dívida'} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="debt-name" className={label}>A quem deve, ou o que está a pagar</label>
                    <input id="debt-name" type="text" required maxLength={120} value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Ex: empréstimo do banco" aria-describedby="debt-name-error" className={field} />
                    <FieldError id="debt-name-error">{errors.name}</FieldError>
                </div>
                <div>
                    <label htmlFor="debt-total" className={label}>{debt ? 'Total da dívida (MT)' : 'Quanto falta pagar (MT)'}</label>
                    <input id="debt-total" type="number" inputMode="decimal" min="0.01" step="0.01" required value={data.total_amount} onChange={(e) => setData('total_amount', e.target.value)} aria-describedby="debt-total-hint debt-total-error" className={field} />
                    <p id="debt-total-hint" className="text-[13px] text-gray-600 mt-1">{debt?.paid > 0 ? `Inclui os ${money(debt.paid)} que já pagou.` : 'Se houver juros, escreva o total já com eles.'}</p>
                    <FieldError id="debt-total-error">{errors.total_amount}</FieldError>
                </div>
                <div>
                    <label htmlFor="debt-monthly" className={label}>Quanto quer pagar por mês (MT)</label>
                    <input id="debt-monthly" type="number" inputMode="decimal" min="0.01" step="0.01" value={data.monthly_payment} onChange={(e) => setData('monthly_payment', e.target.value)} aria-describedby="debt-monthly-hint debt-monthly-error" className={field} />
                    <p id="debt-monthly-hint" className="text-[13px] text-gray-600 mt-1">Opcional. Pode simular valores e decidir depois.</p>
                    <FieldError id="debt-monthly-error">{errors.monthly_payment}</FieldError>
                </div>
                <button type="submit" disabled={processing} className={`${filled} w-full`}>{processing ? 'Salvando...' : debt ? 'Salvar alterações' : 'Registrar dívida'}</button>
            </form>
        </Sheet>
    );
}

function PaymentForm({ debt, incomes, month, onClose }) {
    const suggested = debt.monthly ? Math.min(debt.monthly, debt.remaining) : '';
    const { data, setData, post, processing, errors } = useForm({
        amount: suggested, paid_at: today(), income_id: incomes.find((i) => i.left >= suggested)?.id ?? '', payment_method: '',
    });
    const amount = Number(data.amount) || 0;
    const left = Math.max(0, debt.remaining - amount);
    const available = month.income - month.spent - month.saved;
    const thisMonth = data.paid_at.slice(0, 7) === month.key;
    const income = incomes.find((i) => i.id === Number(data.income_id));

    function submit(e) {
        e.preventDefault();
        post(route('debts.pay', debt.id), { preserveScroll: true, onSuccess: onClose });
    }

    return (
        <Sheet title={`Pagar: ${debt.name}`} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="pay-amount" className={label}>Quanto pagou (MT)</label>
                    <input id="pay-amount" type="number" inputMode="decimal" min="0.01" max={debt.remaining} step="0.01" required value={data.amount} onChange={(e) => setData('amount', e.target.value)} aria-describedby="pay-amount-error" className={`${field} !text-[20px] font-semibold tabular-nums`} />
                    <div className="flex flex-wrap gap-x-2 -mx-2 text-brand-800">
                        {suggested !== '' && suggested < debt.remaining && <button type="button" onClick={() => setData('amount', suggested)} className={quiet}>Valor mensal, {money(suggested)}</button>}
                        <button type="button" onClick={() => setData('amount', debt.remaining)} className={quiet}>Pagar tudo, {money(debt.remaining)}</button>
                    </div>
                    <FieldError id="pay-amount-error">{errors.amount}</FieldError>
                </div>
                <div>
                    <label htmlFor="pay-income" className={label}>De que renda saiu</label>
                    <select id="pay-income" value={data.income_id} onChange={(e) => setData('income_id', e.target.value)} className={`${field} !pr-10 text-ellipsis`}>
                        {incomes.map((i) => <option key={i.id} value={i.id}>{i.name} de {date(i.received_at)}, restam {money(i.left)}</option>)}
                        <option value="">Nenhuma em particular</option>
                    </select>
                    <FieldError id="pay-income-error">{errors.income_id}</FieldError>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="pay-date" className={label}>Data</label>
                        <input id="pay-date" type="date" required max={today()} value={data.paid_at} onChange={(e) => setData('paid_at', e.target.value)} className={field} />
                        <FieldError id="pay-date-error">{errors.paid_at}</FieldError>
                    </div>
                    <div>
                        <label htmlFor="pay-method" className={label}>Forma de pagamento</label>
                        <select id="pay-method" value={data.payment_method} onChange={(e) => setData('payment_method', e.target.value)} className={field}>
                            <option value="">Opcional</option>
                            {Object.entries(PAYMENT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                    </div>
                </div>
                {amount > 0 && amount <= debt.remaining && (
                    <dl aria-live="polite" className="rounded-lg bg-gray-50 px-4 py-3 space-y-1 text-[14px] text-gray-700 tabular-nums">
                        <div className="flex justify-between gap-4"><dt>Fica a dever</dt><dd className="font-semibold whitespace-nowrap text-gray-900">{money(left)}</dd></div>
                        {income && income.left >= amount && <div className="flex justify-between gap-4"><dt>Resta desta renda</dt><dd className="font-semibold whitespace-nowrap text-gray-900">{money(income.left - amount)}</dd></div>}
                        {thisMonth && <div className="flex justify-between gap-4"><dt>Sobra neste mês</dt><dd className={`font-semibold whitespace-nowrap ${available - amount < 0 ? 'text-red-700' : 'text-gray-900'}`}>{money(available - amount).replace('-', '−')}</dd></div>}
                    </dl>
                )}
                <button type="submit" disabled={processing} className={`${filled} w-full`}>{processing ? 'Salvando...' : 'Registrar pagamento'}</button>
                <p className="text-[13px] text-gray-600">O pagamento entra nas despesas do mês, por isso já sai da sua renda no painel.</p>
            </form>
        </Sheet>
    );
}

function Payments({ debt }) {
    function remove(p) {
        if (confirm(`Remover o pagamento de ${money(p.amount)}? O valor volta à dívida e à renda.`)) {
            router.delete(route('debts.payments.destroy', [debt.id, p.id]), { preserveScroll: true });
        }
    }

    return (
        <details className="border-t border-gray-100">
            <summary className={`px-5 sm:px-6 min-h-[48px] flex items-center text-[14px] font-semibold text-brand-800 cursor-pointer hover:underline ${focus}`}>
                {debt.payments.length === 1 ? 'Ver 1 pagamento' : `Ver ${debt.payments.length} pagamentos`}
            </summary>
            <ul className="pb-2">
                {debt.payments.map((p) => (
                    <li key={p.id} className="px-5 sm:px-6 py-1.5 border-t border-gray-100 flex items-center gap-4 text-[14px]">
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 tabular-nums">{money(p.amount)}</p>
                            <p className="text-[13px] text-gray-600 truncate">{[date(p.paid_at), p.income && `de ${p.income}`, PAYMENT_LABELS[p.payment_method]].filter(Boolean).join(', ')}</p>
                        </div>
                        <button type="button" onClick={() => remove(p)} aria-label={`Remover pagamento de ${money(p.amount)}, ${date(p.paid_at)}`} className={`${quiet} text-red-700`}>Remover</button>
                    </li>
                ))}
            </ul>
        </details>
    );
}

function DebtCard({ debt, currentMonth, onPay, onEdit }) {
    const [monthly, setMonthly] = useState(debt.monthly ? String(debt.monthly) : '');
    const [saving, setSaving] = useState(false);
    const settled = debt.remaining <= 0;
    const changed = Number(monthly) > 0 && Number(monthly) !== debt.monthly;
    const pct = Math.min(100, (debt.paid / debt.total) * 100);

    function saveMonthly() {
        router.put(route('debts.update', debt.id), { name: debt.name, total_amount: debt.total, monthly_payment: monthly },
            { preserveScroll: true, onStart: () => setSaving(true), onFinish: () => setSaving(false) });
    }

    function remove() {
        if (confirm(`Apagar a dívida "${debt.name}"?${debt.payments.length ? ' Os pagamentos já feitos continuam nas despesas.' : ''}`)) {
            router.delete(route('debts.destroy', debt.id), { preserveScroll: true });
        }
    }

    return (
        <li className={card}>
            <div className="p-5 sm:p-6 grid gap-x-12 gap-y-7 md:grid-cols-2">
                <div className="flex flex-col">
                    <h3 className="text-[17px] font-bold text-gray-900 break-words">{debt.name}</h3>
                    <p className="text-[14px] text-gray-600 mt-3">{settled ? 'Dívida paga' : 'Falta pagar'}</p>
                    <p className="text-[32px] leading-tight font-bold tracking-[-0.03em] tabular-nums text-gray-900">{money(settled ? debt.total : debt.remaining)}</p>
                    {!settled && (
                        <>
                            <div aria-hidden="true" className="h-2 rounded-full bg-gray-100 overflow-hidden mt-3"><div className="h-full rounded-full bg-brand-800" style={{ width: `${pct}%` }} /></div>
                            <p className="text-[14px] text-gray-600 mt-2 tabular-nums">Pagou {money(debt.paid)} de {money(debt.total)}</p>
                        </>
                    )}
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 mt-5 md:mt-auto md:pt-5">
                        {!settled && <button type="button" onClick={onPay} className={`${filled} w-full sm:w-auto sm:mr-2`}>Registrar pagamento</button>}
                        <button type="button" onClick={onEdit} aria-label={`Editar ${debt.name}`} className={`${quiet} text-brand-800`}>Editar</button>
                        <button type="button" onClick={remove} aria-label={`Apagar ${debt.name}`} className={`${quiet} text-red-700`}>Apagar</button>
                    </div>
                </div>
                {!settled && (
                    <div className="md:border-l md:border-gray-100 md:pl-12">
                        <PayoffCalculator id={`debt-${debt.id}`} remaining={debt.remaining} start={firstPayment(debt, currentMonth)} monthly={monthly} onChange={setMonthly} />
                        {changed && <button type="button" disabled={saving} onClick={saveMonthly} className={`${tinted} mt-3`}>{saving ? 'Salvando...' : `Usar ${money(monthly)} por mês`}</button>}
                    </div>
                )}
            </div>
            {debt.payments.length > 0 && <Payments debt={debt} />}
        </li>
    );
}

function Summary({ open, currentMonth }) {
    const owed = open.reduce((sum, d) => sum + d.remaining, 0);
    const monthly = open.reduce((sum, d) => sum + Math.min(d.monthly ?? 0, d.remaining), 0);
    const plans = open.map((d) => payoff(d.remaining, d.monthly, firstPayment(d, currentMonth)));
    const end = plans.every((p) => p?.end) ? plans.map((p) => p.end).sort().at(-1) : null;

    return (
        <section aria-label="Resumo" className={`${card} p-5 sm:p-6`}>
            <p className="text-[20px] leading-snug font-bold text-gray-900 tracking-tight text-balance">
                {end ? `Sem dívidas em ${monthYear(end)}` : `Deve ${money(owed)} no total`}
            </p>
            <p className="text-[14px] leading-relaxed text-gray-600 mt-1 max-w-[70ch]">
                {end
                    ? `Faltam ${money(owed)}. Para cumprir, são ${money(monthly)} por mês.`
                    : 'Defina um valor mensal em cada dívida para saber quando acaba.'}
            </p>
        </section>
    );
}

export default function Index({ debts, incomes, month }) {
    const [form, setForm] = useState(null); // { type: 'debt' | 'pay', debt? }
    // Kept while the dialog closes, so its content does not vanish mid-transition
    const [visible, setVisible] = useState(false);
    const show = (next) => { setForm(next); setVisible(true); };
    const close = () => setVisible(false);

    const open = debts.filter((d) => d.remaining > 0);
    const settled = debts.filter((d) => d.remaining <= 0);
    const cards = (list) => list.map((d) => (
        <DebtCard key={`${d.id}-${d.monthly}`} debt={d} currentMonth={month.key} onPay={() => show({ type: 'pay', debt: d })} onEdit={() => show({ type: 'debt', debt: d })} />
    ));

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-4">
                    <h2 className="text-[17px] font-bold text-gray-900 tracking-tight">Dívidas</h2>
                    {debts.length > 0 && <button type="button" onClick={() => show({ type: 'debt' })} className={filled}>Nova dívida</button>}
                </div>
            }
        >
            <Head title="Dívidas" />
            <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-8 py-5 pb-28 lg:pb-10 space-y-4">
                {open.length > 0 && <Summary open={open} currentMonth={month.key} />}
                {open.length > 0 && <ul className="space-y-4">{cards(open)}</ul>}
                {settled.length > 0 && (
                    <section aria-labelledby="settled-title" className="pt-4">
                        <h3 id="settled-title" className="text-[16px] font-bold text-gray-900 mb-3">Já pagas</h3>
                        <ul className="space-y-4">{cards(settled)}</ul>
                    </section>
                )}
                {debts.length === 0 && (
                    <section className={`${card} p-6 sm:p-8`}>
                        <h3 className="text-[20px] font-bold text-gray-900 tracking-tight">Saiba quando acaba de pagar</h3>
                        <p className="text-[15px] leading-relaxed text-gray-600 mt-1 mb-5 max-w-[60ch]">Registre quanto deve e quanto pode pagar por mês. Cada pagamento, do valor que for, baixa a dívida e sai da sua renda.</p>
                        <button type="button" onClick={() => show({ type: 'debt' })} className={filled}>Registrar dívida</button>
                    </section>
                )}
            </div>
            <Modal show={visible} onClose={close} maxWidth="md">
                {form?.type === 'debt' && <DebtForm debt={form.debt} onClose={close} />}
                {form?.type === 'pay' && <PaymentForm debt={form.debt} incomes={incomes} month={month} onClose={close} />}
            </Modal>
            <FlashToast />
        </AuthenticatedLayout>
    );
}
