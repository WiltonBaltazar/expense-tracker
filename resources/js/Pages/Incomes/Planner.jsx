import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { SOURCE_LABELS } from '@/lib/catalog';
import { addMonths, affordableSavings, longestSpread, monthsBetween, simulate } from '@/lib/incomePlan';
import { fmtShort } from '@/lib/money';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useMemo } from 'react';

const NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const monthName = (key) => NAMES[Number(key.slice(5)) - 1];
const monthLabel = (key) => `${monthName(key)} ${key.slice(0, 4)}`;
const num = (v) => Math.round(v).toLocaleString('pt-BR').replace('-', '−');
const plural = (n) => (n === 1 ? 'mês' : 'meses');

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700';
const card = 'bg-white rounded-xl border border-black/7 shadow-sm';
const label = 'block text-[13px] font-semibold text-gray-700 mb-1.5';
const field = 'w-full min-h-[42px] px-3 py-2 rounded-lg bg-gray-50 border border-black/10 text-[14px] text-gray-900 focus:border-brand-700 focus:ring-2 focus:ring-brand-500/20 focus:bg-white';

const incomeName = (i) => i.description || (SOURCE_LABELS[i.source] ?? i.source);
const incomeDate = (i) => i.received_at.split('-').reverse().join('/');

function planFields(plan, incomes) {
    return {
        income_id: incomes.some((i) => i.id === plan.income_id) ? plan.income_id : '', name: plan.name, amount: plan.amount, months: plan.months, start_month: plan.start_month,
        wants_pct: plan.wants_pct, savings_pct: plan.savings_pct, other_income: plan.other_income,
    };
}

function Slider({ id, title, value, onChange, max = 100, min = 0, reading, hint }) {
    return (
        <div>
            <div className="flex items-baseline justify-between gap-3 mb-1">
                <label htmlFor={id} className="text-[13px] font-semibold text-gray-700">{title}</label>
                <span className="text-[13.5px] font-semibold text-gray-900 tabular-nums">{reading}</span>
            </div>
            <input id={id} type="range" min={min} max={max} value={value} aria-valuetext={reading}
                onChange={(e) => onChange(Number(e.target.value))} style={{ accentColor: '#006B47' }} className={`w-full h-7 cursor-pointer rounded ${focus}`} />
            {hint && <p className="text-[12.5px] text-gray-600">{hint}</p>}
        </div>
    );
}

function Verdict({ plan, result, bills, everydayAverage, maxMonths, apply }) {
    const { rows, saved, short } = result;
    const first = rows[0];
    const hasBills = rows.some((r) => r.bills > 0);
    const worst = rows.reduce((a, b) => (b.free < a.free ? b : a));
    const spread = short.length ? longestSpread(plan, bills, plan.months - 1) : null;
    const savings = short.length ? affordableSavings(plan, bills) : null;
    const lasts = !short.length && hasBills ? longestSpread(plan, bills, maxMonths) : null;
    const button = `min-h-[40px] px-3.5 rounded-lg text-[13px] font-semibold text-brand-800 bg-brand-50 hover:bg-brand-100 transition-colors ${focus}`;

    return (
        <section aria-labelledby="verdict" className={`${card} p-5 sm:p-6`}>
            <div aria-live="polite">
                <h3 id="verdict" className="text-[20px] leading-snug font-bold text-gray-900 tracking-tight text-balance">
                    {short.length > 0
                        ? `Em ${plan.months} meses, este dinheiro não chega para as contas`
                        : first.save > 0
                        ? `Deste rendimento, pode usar ${fmtShort(first.share - first.save)} e guardar ${fmtShort(first.save)} por mês`
                        : `Deste rendimento, pode usar ${fmtShort(first.share)} por mês, sem guardar nada`}
                </h3>
                <p className="text-[14px] leading-relaxed text-gray-600 mt-1 max-w-[70ch]">
                    De {monthLabel(first.key)} a {monthLabel(rows[rows.length - 1].key)}.
                    {saved > 0 && ` No fim terá guardado ${fmtShort(saved)}.`}
                </p>

                {short.length > 0 ? (
                    <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-[13.5px] leading-relaxed text-red-900">
                        <p className="font-semibold">
                            As contas fixas passam do que tem em {short.length} {plural(short.length)}
                        </p>
                        <p>O pior é {monthLabel(worst.key)}: faltam {fmtShort(-worst.free)}.
                            {!spread && savings === null && ' Nem sem guardar nada chega: precisa de outro rendimento ou de contas mais baixas.'}
                        </p>
                    </div>
                ) : (
                    <p className="text-[14px] leading-relaxed text-gray-800 mt-3 max-w-[70ch]">
                        {hasBills
                            ? <>Depois das contas fixas, no mês mais apertado ({monthName(worst.key)}) ficam <strong className="font-semibold">{fmtShort(worst.free)}</strong> para o dia a dia.</>
                            : <>Não tem despesas que se repetem registadas, por isso a simulação não desconta contas. <Link href={route('expenses.index')} className="font-semibold text-brand-800 underline underline-offset-2">Registar despesas</Link></>}
                        {everydayAverage !== null && ` Nos últimos meses, os seus gastos avulsos foram em média ${fmtShort(everydayAverage)} por mês${worst.free < everydayAverage ? ', mais do que sobra.' : '.'}`}
                        {lasts > plan.months && ` Com esta divisão, o dinheiro cobre as contas até ${lasts} meses.`}
                    </p>
                )}
            </div>

            {(spread || (savings !== null && savings < plan.savingsPct)) && (
                <div className="flex flex-wrap gap-2 mt-3">
                    {spread && <button type="button" className={button} onClick={() => apply({ months: spread })}>Distribuir por {spread} meses</button>}
                    {savings !== null && savings < plan.savingsPct && (
                        <button type="button" className={button} onClick={() => apply({ savings_pct: savings })}>
                            {savings === 0 ? 'Não guardar nada' : `Guardar só ${savings}%`}
                        </button>
                    )}
                </div>
            )}

            <dl className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-2 text-[14px]">
                {[['Necessidades', first.needs], ['Desejos', first.wants], ['Poupança', first.save]].map(([title, value]) => (
                    <div key={title} className="flex sm:block justify-between gap-3">
                        <dt className="text-gray-600">{title}</dt>
                        <dd className="font-semibold text-gray-900 tabular-nums">{fmtShort(value)} por mês</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

function MonthTable({ rows, currentMonth }) {
    const withOther = rows.some((r) => r.other > 0);
    const columns = [
        ['share', 'Deste rendimento'],
        ...(withOther ? [['other', 'Outro rendimento']] : []),
        ['save', 'Guardar'],
        ['bills', 'Contas fixas'],
        ['free', 'Fica para gastar'],
        ['saved', 'Total guardado'],
    ];
    const tone = (key, v) => (key === 'free' ? `font-semibold ${v < 0 ? 'text-red-600' : 'text-gray-900'}` : 'text-gray-700');

    return (
        <section aria-labelledby="months-title" className={`${card} py-5`}>
            <h3 id="months-title" className="px-5 text-[16px] font-bold text-gray-900">Mês a mês</h3>
            <p className="px-5 text-[13px] text-gray-600 mt-0.5">Valores em MT. O que fica para gastar já desconta a poupança e as contas fixas.</p>

            <table className="hidden sm:table w-full mt-3 text-[13px]">
                <thead>
                    <tr className="text-gray-600">
                        <th scope="col" className="text-left font-medium py-2 pl-5">Mês</th>
                        {columns.map(([key, title]) => <th key={key} scope="col" className="text-right font-medium py-2 pl-2 last:pr-5">{title}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.key} className={`border-t border-gray-100 ${r.key === currentMonth ? 'bg-brand-50' : ''}`}>
                            <th scope="row" className="text-left font-medium text-gray-900 py-2.5 pl-5 whitespace-nowrap first-letter:uppercase">{monthLabel(r.key)}</th>
                            {columns.map(([key]) => <td key={key} className={`text-right tabular-nums py-2.5 pl-2 last:pr-5 ${tone(key, r[key])}`}>{num(r[key])}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>

            <ul className="sm:hidden mt-2">
                {rows.map((r) => (
                    <li key={r.key} className={`px-5 py-3 border-t border-gray-100 ${r.key === currentMonth ? 'bg-brand-50' : ''}`}>
                        <div className="flex justify-between gap-3 text-[14px]">
                            <span className="font-semibold text-gray-900 first-letter:uppercase">{monthLabel(r.key)}</span>
                            <span className={`tabular-nums ${tone('free', r.free)}`}>{r.free < 0 ? `faltam ${num(-r.free)}` : `${num(r.free)} para gastar`}</span>
                        </div>
                        <dl className="mt-1.5 grid grid-cols-2 gap-x-6 gap-y-0.5 text-[12.5px]">
                            {columns.filter(([key]) => key !== 'free').map(([key, title]) => (
                                <div key={key} className="flex justify-between gap-2">
                                    <dt className="text-gray-600">{title}</dt>
                                    <dd className="text-gray-900 tabular-nums">{num(r[key])}</dd>
                                </div>
                            ))}
                        </dl>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function SavedPlans({ plans, activeId, currentMonth }) {
    function remove(plan) {
        if (confirm(`Apagar o plano "${plan.name}"?`)) router.delete(route('incomes.plans.destroy', plan.id));
    }

    return (
        <section aria-labelledby="plans-title" className={`${card} py-5`}>
            <h3 id="plans-title" className="px-5 text-[16px] font-bold text-gray-900 mb-2">Planos guardados</h3>
            <ul>
                {plans.map((p) => {
                    const { rows } = simulate({ amount: p.amount, months: p.months, start: p.start_month, wantsPct: p.wants_pct, savingsPct: p.savings_pct, otherIncome: p.other_income });
                    const index = monthsBetween(p.start_month, currentMonth);
                    const now = rows[index];
                    return (
                        <li key={p.id} className={`px-5 py-3 border-t border-gray-100 flex flex-wrap items-center gap-x-4 gap-y-1 ${p.id === activeId ? 'bg-brand-50' : ''}`}>
                            <div className="flex-1 min-w-[200px]">
                                <p className="text-[14px] font-semibold text-gray-900 break-words">{p.name}</p>
                                <p className="text-[13px] text-gray-600">
                                    {fmtShort(p.amount)} em {p.months} meses. {now
                                        ? `Mês ${index + 1} de ${p.months}: usar ${fmtShort(now.share - now.save)}, guardar ${fmtShort(now.save)}.`
                                        : index < 0 ? `Começa em ${monthLabel(p.start_month)}.` : 'Terminado.'}
                                </p>
                            </div>
                            <div className="flex gap-1 -mx-2 text-[13px] font-semibold">
                                {p.id === activeId
                                    ? <span className="px-2 min-h-[40px] flex items-center text-brand-800">Aberto</span>
                                    : <Link href={route('incomes.planner', { plano: p.id })} aria-label={`Abrir ${p.name}`} className={`px-2 min-h-[40px] flex items-center rounded text-brand-800 hover:underline ${focus}`}>Abrir</Link>}
                                <button type="button" onClick={() => remove(p)} aria-label={`Apagar ${p.name}`} className={`px-2 min-h-[40px] rounded text-red-700 hover:underline ${focus}`}>Apagar</button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

function Planner({ incomes, regularIncome, split, bills, everydayAverage, plans, currentMonth, maxStart, maxMonths, selectedIncome, activePlan }) {
    // Without a choice, start from a recent one-off payment: that is the money people need to stretch
    const chosen = activePlan ? null : incomes.find((i) => i.id === selectedIncome)
        ?? incomes.find((i) => i.one_off && i.received_at.slice(0, 7) >= addMonths(currentMonth, -3))
        ?? incomes[0];
    const { data, setData, post, put, transform, processing, errors } = useForm(activePlan ? planFields(activePlan, incomes) : {
        income_id: chosen?.id ?? '',
        name: chosen ? incomeName(chosen).slice(0, 120) : '',
        amount: chosen?.amount ?? '',
        months: 6,
        start_month: currentMonth,
        wants_pct: Math.min(split.wants, 100 - split.savings),
        savings_pct: split.savings,
        other_income: chosen?.other_income ?? regularIncome,
    });

    const change = (values) => setData((d) => ({ ...d, ...values }));

    function pickIncome(id) {
        const income = incomes.find((i) => i.id === Number(id));
        change(income
            ? { income_id: income.id, name: incomeName(income).slice(0, 120), amount: income.amount, other_income: income.other_income }
            : { income_id: '', other_income: regularIncome });
    }

    const plan = {
        amount: Number(data.amount) || 0, months: data.months, start: data.start_month,
        wantsPct: data.wants_pct, savingsPct: data.savings_pct, otherIncome: Number(data.other_income) || 0,
    };
    const result = useMemo(() => simulate(plan, bills), [data, bills]);
    const ready = plan.amount >= 1;
    const tightest = Math.min(...result.rows.map((r) => r.free));

    const firstStart = data.start_month < currentMonth ? data.start_month : currentMonth;
    const starts = Array.from({ length: monthsBetween(firstStart, maxStart) + 1 }, (_, i) => addMonths(firstStart, i));

    function save(asNew) {
        transform((d) => ({ ...d, income_id: d.income_id || null, other_income: d.other_income || 0 }));
        const options = { preserveScroll: true };
        activePlan && !asNew ? put(route('incomes.plans.update', activePlan.id), options) : post(route('incomes.plans.store'), options);
    }

    const error = (key) => errors[key] && <p id={`${key}-error`} role="alert" className="text-[12.5px] text-red-600 mt-1">{errors[key]}</p>;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
            <form onSubmit={(e) => { e.preventDefault(); save(false); }} aria-label="Simulação" className={`${card} p-5 space-y-5`}>
                {incomes.length > 0 && (
                    <div>
                        <label htmlFor="income" className={label}>Rendimento</label>
                        <select id="income" value={data.income_id} onChange={(e) => pickIncome(e.target.value)} className={`${field} !pr-10 text-ellipsis`}>
                            {incomes.map((i) => <option key={i.id} value={i.id}>{incomeName(i)}, {fmtShort(i.amount)} ({incomeDate(i)})</option>)}
                            <option value="">Outro valor</option>
                        </select>
                        {error('income_id')}
                    </div>
                )}
                <div>
                    <label htmlFor="amount" className={label}>Valor a distribuir (MT)</label>
                    <input id="amount" type="number" inputMode="decimal" min="1" step="0.01" required value={data.amount} onChange={(e) => setData('amount', e.target.value)} className={field} />
                    {error('amount')}
                </div>
                <Slider id="months" title="Distribuir por" min={2} max={maxMonths} value={data.months} onChange={(v) => setData('months', v)} reading={`${data.months} meses`} />
                {error('months')}
                <div>
                    <label htmlFor="start" className={label}>Primeiro mês</label>
                    <select id="start" value={data.start_month} onChange={(e) => setData('start_month', e.target.value)} className={field}>
                        {starts.map((key) => <option key={key} value={key}>{monthLabel(key)}</option>)}
                    </select>
                    {error('start_month')}
                </div>

                <fieldset className="pt-4 border-t border-gray-100 space-y-3">
                    <legend className="sr-only">Divisão do rendimento</legend>
                    <Slider id="savings" title="Guardar" value={data.savings_pct} reading={`${data.savings_pct}%`}
                        onChange={(v) => change({ savings_pct: v, wants_pct: Math.min(data.wants_pct, 100 - v) })} />
                    <Slider id="wants" title="Desejos" value={data.wants_pct} reading={`${data.wants_pct}%`}
                        onChange={(v) => change({ wants_pct: v, savings_pct: Math.min(data.savings_pct, 100 - v) })} />
                    <p className="flex justify-between text-[13px]">
                        <span className="font-semibold text-gray-700">Necessidades</span>
                        <span className="text-gray-900 tabular-nums">o resto, {100 - data.wants_pct - data.savings_pct}%</span>
                    </p>
                    {error('savings_pct')}
                    {ready && (
                        <p className="lg:hidden rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] text-gray-900">
                            Por mês: usar {fmtShort(result.rows[0].share - result.rows[0].save)}, guardar {fmtShort(result.rows[0].save)}.
                            {tightest < 0 && <span className="font-semibold text-red-700"> Faltam até {fmtShort(-tightest)} para as contas.</span>}
                        </p>
                    )}
                </fieldset>

                <div className="pt-4 border-t border-gray-100">
                    <label htmlFor="other" className={label}>Outro rendimento por mês (MT)</label>
                    <input id="other" type="number" inputMode="decimal" min="0" step="0.01" value={data.other_income} onChange={(e) => setData('other_income', e.target.value)} aria-describedby="other-hint" className={field} />
                    <p id="other-hint" className="text-[12.5px] text-gray-600 mt-1">Ajuda a pagar as contas. Ponha 0 se vai viver só deste rendimento.</p>
                    {error('other_income')}
                </div>

                <div className="pt-4 border-t border-gray-100">
                    <label htmlFor="name" className={label}>Nome do plano</label>
                    <input id="name" type="text" maxLength={120} required value={data.name} onChange={(e) => setData('name', e.target.value)} className={field} />
                    {error('name')}
                    <button type="submit" disabled={processing || !ready} className="btn-primary w-full mt-3 text-[13.5px]" style={{ background: '#006B47' }}>
                        {processing ? 'A guardar...' : activePlan ? 'Guardar alterações' : 'Guardar plano'}
                    </button>
                    {activePlan && (
                        <div className="flex justify-between mt-2 text-[13px] font-semibold text-brand-800">
                            <button type="button" disabled={processing || !ready} onClick={() => save(true)} className={`min-h-[40px] rounded hover:underline ${focus}`}>Guardar como novo</button>
                            <Link href={route('incomes.planner')} className={`min-h-[40px] flex items-center rounded hover:underline ${focus}`}>Nova simulação</Link>
                        </div>
                    )}
                    <p className="text-[12.5px] text-gray-600 mt-2">É só uma simulação: não muda os seus rendimentos nem o painel.</p>
                </div>
            </form>

            <div className="space-y-4 min-w-0">
                {ready ? (
                    <>
                        <Verdict plan={plan} result={result} bills={bills} everydayAverage={everydayAverage} maxMonths={maxMonths} apply={change} />
                        <MonthTable rows={result.rows} currentMonth={currentMonth} />
                    </>
                ) : (
                    <section className={`${card} p-6`}>
                        <h3 className="text-[16px] font-bold text-gray-900">Escreva o valor a distribuir</h3>
                        <p className="text-[14px] text-gray-600 mt-1">Vai ver quanto pode usar e guardar em cada mês, já com as suas contas fixas descontadas.</p>
                    </section>
                )}
                {plans.length > 0 && <SavedPlans plans={plans} activeId={activePlan?.id} currentMonth={currentMonth} />}
            </div>
        </div>
    );
}

export default function PlannerPage(props) {
    const activePlan = props.plans.find((p) => p.id === props.selectedPlan) ?? null;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <Link href={route('incomes.index')} className={`text-[12.5px] font-semibold text-brand-800 hover:underline rounded ${focus}`}>Rendimentos</Link>
                    <h2 className="text-[17px] font-bold text-gray-900 tracking-tight">Distribuir rendimento</h2>
                </div>
            }
        >
            <Head title="Distribuir rendimento" />
            <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-8 py-5 pb-28 lg:pb-10">
                {/* A new key starts the form afresh when another plan or income is opened */}
                <Planner key={`${activePlan?.id ?? 'new'}-${props.selectedIncome ?? ''}`} {...props} activePlan={activePlan} />
            </div>
        </AuthenticatedLayout>
    );
}
