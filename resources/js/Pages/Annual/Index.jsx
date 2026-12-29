import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import EmptySplit from '@/Components/EmptySplit';
import SplitFields from '@/Components/SplitFields';
import { Head, Link, usePage } from '@inertiajs/react';
import { Fragment, useState } from 'react';
import { fmtShort } from '@/lib/money';

const num = (v) => Math.round(v).toLocaleString('pt-BR').replace('-', '−');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700';

const Chevron = ({ open }) => (
    <svg aria-hidden="true" width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"
        className={`flex-shrink-0 text-gray-500 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
);

function YearLink({ year, enabled, label, d }) {
    const cls = 'w-10 h-10 flex items-center justify-center rounded-lg border border-black/10 bg-white text-gray-600';
    const icon = <svg aria-hidden="true" width="13" height="13" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>;
    return enabled
        ? <Link href={route('annual.index', { ano: year })} aria-label={label} className={`${cls} hover:border-black/20 hover:text-gray-900 ${focus}`}>{icon}</Link>
        : <span aria-hidden="true" className={`${cls} opacity-30`}>{icon}</span>;
}

function Overview({ summary }) {
    const { year, months, income, expenses, buckets, savings, balance, carried, wallet } = summary;
    const split = usePage().props.auth.split;
    const parts = [['necessidades', buckets.necessidades?.total ?? 0], ['desejos', buckets.desejos?.total ?? 0], ['economia', savings.total]].map(([key, total], i) => {
        const share = Math.round((total / income.total) * 100);
        return { key, share: split[i], label: `${share}% do rendimento`, value: fmtShort(total), note: `O plano atual é ${split[i]}%`, used: split[i] > 0 ? share / split[i] : null };
    });
    const spentMonths = months.map((m, i) => ({ ...m, spent: expenses.values[i] })).filter(m => m.spent > 0);
    const costliest = spentMonths.reduce((a, b) => (b.spent > (a?.spent ?? 0) ? b : a), null);
    const negative = months.filter((m, i) => income.values[i] > 0 && balance.values[i] < 0).length;

    return (
        <section aria-labelledby="year-title" className="bg-white rounded-xl border border-black/7 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6">
            <h3 id="year-title" className="text-[20px] leading-snug font-bold text-gray-900 tracking-tight text-balance">
                {balance.total < 0 ? `Em ${year} gastou ${fmtShort(-balance.total)} a mais do que ganhou` : `Em ${year} ganhou ${fmtShort(balance.total)} a mais do que gastou`}
            </h3>
            <p className="text-[14px] leading-relaxed text-gray-600 mt-1 max-w-[70ch]">
                {costliest && `${cap(costliest.label)} foi o mês mais caro, com ${fmtShort(costliest.spent)}. `}
                {carried !== 0 && `Começou o ano com ${fmtShort(carried)} na carteira. `}
                {negative > 0 && `Os gastos passaram o rendimento em ${negative} ${negative === 1 ? 'mês' : 'meses'}.`}
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-4 gap-x-8 gap-y-2 mt-4 text-[14px]">
                {[['Rendimento', income.total], ['Gastos', expenses.total], ['Guardado na poupança', savings.total], [months.some((m) => m.is_current) ? 'Na carteira agora' : 'Na carteira no fim do ano', wallet.total]].map(([l, v]) => (
                    <div key={l} className="flex sm:block justify-between gap-3">
                        <dt className="text-gray-600">{l}</dt>
                        <dd className="font-semibold text-gray-900 tabular-nums">{fmtShort(v)}</dd>
                    </div>
                ))}
            </dl>
            <a href={route('annual.export', { year })} className={`mt-5 inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg text-[13px] font-semibold text-brand-800 bg-brand-50 hover:bg-brand-100 transition-colors ${focus}`}>
                <svg aria-hidden="true" width="15" height="15" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
                Exportar {year} para Excel
            </a>
            </div>
            {income.total > 0 && <SplitFields label={`Para onde foi o rendimento de ${year}`} parts={parts} />}
        </section>
    );
}

function YearTable({ summary, open, toggle }) {
    const { months, income, groups, expenses, savings, balance, lent, wallet } = summary;
    const anyLent = lent.values.some((v) => v !== 0);

    const cells = (row, { strong = false, signed = false } = {}) => (
        <>
            {row.values.map((v, i) => (
                <td key={months[i].key} className={`px-1.5 py-2 text-right tabular-nums whitespace-nowrap ${months[i].is_current ? 'bg-brand-50' : ''} ${signed && v < 0 ? 'text-red-600' : ''}`}>
                    {months[i].is_future ? '' : v === 0 ? <span className="text-gray-500">–</span> : num(v)}
                </td>
            ))}
            <td className={`pl-2 pr-5 py-2 text-right tabular-nums whitespace-nowrap ${strong ? 'font-bold' : 'font-semibold'} ${signed && row.total < 0 ? 'text-red-600' : 'text-gray-900'}`}>{num(row.total)}</td>
        </>
    );
    const head = 'sticky left-0 bg-white text-left py-2 pl-5 pr-3 z-10';

    const section = (key, label, row, rows) => (
        <Fragment key={key}>
            <tr className="border-t border-gray-100 text-gray-800">
                <th scope="row" className={`${head} font-medium`}>
                    <button type="button" onClick={() => toggle(key)} aria-expanded={open.has(key)} className={`flex items-center gap-2 text-left rounded min-h-[28px] hover:text-gray-950 ${focus}`}>
                        <Chevron open={open.has(key)} />{label}
                    </button>
                </th>
                {cells(row)}
            </tr>
            {open.has(key) && rows.map(r => (
                <tr key={r.key} className="text-gray-600">
                    <th scope="row" className={`${head} font-normal !pl-10`}>{r.label}</th>
                    {cells(r)}
                </tr>
            ))}
        </Fragment>
    );

    return (
        <div className="hidden lg:block bg-white rounded-xl border border-black/7 shadow-sm overflow-x-auto">
            <table className="w-full text-[12.5px] border-collapse">
                <caption className="text-left px-5 pt-5 pb-3 text-[13px] text-gray-500">
                    <span className="block text-[16px] font-bold text-gray-900">Mês a mês</span>
                    Valores em MT. Abra um grupo para ver as categorias, ou um mês para ver o painel.
                </caption>
                <thead>
                    <tr className="text-gray-600">
                        <th scope="col" className={`${head} font-medium`}><span className="sr-only">Linha</span></th>
                        {months.map(m => (
                            <th key={m.key} scope="col" className={`px-1.5 py-2 text-right font-medium ${m.is_current ? 'bg-brand-50 text-gray-900' : ''} ${m.is_future ? 'text-gray-500' : ''}`}>
                                {m.can_open
                                    ? <Link href={route('dashboard', { month: m.key })} aria-label={`Abrir ${m.label}`} className={`underline decoration-gray-300 underline-offset-4 hover:decoration-gray-700 rounded ${focus}`}>{m.label.slice(0, 3)}</Link>
                                    : m.label.slice(0, 3)}
                            </th>
                        ))}
                        <th scope="col" className="pl-2 pr-5 py-2 text-right font-semibold text-gray-900">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {section('income', 'Rendimento', income, income.rows)}
                    {groups.map(g => section(g.key, g.label, g, g.rows))}
                    <tr className="border-t border-gray-300 font-semibold text-gray-900"><th scope="row" className={`${head} font-semibold`}>Total de gastos</th>{cells(expenses, { strong: true })}</tr>
                    <tr className="border-t border-gray-100 font-semibold text-gray-900"><th scope="row" className={`${head} font-semibold`}>Rendimento menos gastos</th>{cells(balance, { strong: true, signed: true })}</tr>
                    <tr className="border-t border-gray-100 text-gray-800"><th scope="row" className={`${head} font-medium`}>Guardado na poupança</th>{cells(savings)}</tr>
                    {anyLent && <tr className="border-t border-gray-100 text-gray-800"><th scope="row" className={`${head} font-medium`}>Emprestado, menos devolvido</th>{cells(lent)}</tr>}
                    <tr className="border-t border-gray-300 font-semibold text-gray-900"><th scope="row" className={`${head} font-semibold pb-4`}>Na carteira, no fim do mês</th>{cells(wallet, { strong: true, signed: true })}</tr>
                </tbody>
            </table>
        </div>
    );
}

function MobileYear({ summary, open, toggle }) {
    const { months, income, groups, expenses, wallet } = summary;
    const past = months.map((m, i) => ({ ...m, i })).filter(m => !m.is_future && (income.values[m.i] > 0 || expenses.values[m.i] > 0)).reverse();

    return (
        <div className="lg:hidden space-y-4">
            <section aria-labelledby="m-months" className="bg-white rounded-xl border border-black/7 shadow-sm">
                <h3 id="m-months" className="text-[16px] font-bold text-gray-900 px-5 pt-5 pb-1">Mês a mês</h3>
                <ul className="divide-y divide-gray-100">
                    {past.map(m => {
                        const Row = m.can_open ? Link : 'div';
                        const left = wallet.values[m.i];
                        return (
                            <li key={m.key}>
                                <Row {...(m.can_open ? { href: route('dashboard', { month: m.key }) } : {})} className={`flex items-center justify-between gap-4 px-5 py-3 ${focus}`}>
                                    <span className="min-w-0">
                                        <span className="block text-[14.5px] font-semibold text-gray-900">{cap(m.label)}</span>
                                        <span className="block text-[12.5px] text-gray-600 tabular-nums">Ganhou {num(income.values[m.i])} · Gastou {num(expenses.values[m.i])}</span>
                                    </span>
                                    <span className="text-right whitespace-nowrap">
                                        <span className="block text-[12.5px] text-gray-600">Na carteira</span>
                                        <span className={`block text-[14px] font-semibold tabular-nums ${left < 0 ? 'text-red-600' : 'text-gray-900'}`}>{num(left)} MT</span>
                                    </span>
                                </Row>
                            </li>
                        );
                    })}
                </ul>
            </section>

            {[{ id: 'm-expenses', title: 'Gastos do ano', items: groups }, { id: 'm-income', title: 'Rendimento do ano', items: income.rows }].map(s => s.items.length > 0 && (
                <section key={s.id} aria-labelledby={s.id} className="bg-white rounded-xl border border-black/7 shadow-sm">
                    <h3 id={s.id} className="text-[16px] font-bold text-gray-900 px-5 pt-5 pb-1">{s.title}</h3>
                    <ul className="divide-y divide-gray-100">
                        {s.items.map(g => (
                            <li key={g.key}>
                                {g.rows ? (
                                    <button type="button" onClick={() => toggle(g.key)} aria-expanded={open.has(g.key)} className={`w-full flex items-center gap-2 px-5 py-3 text-[14.5px] text-left ${focus}`}>
                                        <Chevron open={open.has(g.key)} />
                                        <span className="flex-1 font-medium text-gray-900">{g.label}</span>
                                        <span className="font-semibold tabular-nums text-gray-900">{fmtShort(g.total)}</span>
                                    </button>
                                ) : (
                                    <p className="flex justify-between gap-3 px-5 py-3 text-[14.5px]"><span className="font-medium text-gray-900">{g.label}</span><span className="font-semibold tabular-nums text-gray-900">{fmtShort(g.total)}</span></p>
                                )}
                                {g.rows && open.has(g.key) && (
                                    <ul className="pb-3 pl-10 pr-5 space-y-2 text-[13.5px] text-gray-600">
                                        {g.rows.map(r => <li key={r.key} className="flex justify-between gap-3"><span>{r.label}</span><span className="tabular-nums">{fmtShort(r.total)}</span></li>)}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}

export default function Index({ summary, firstYear, currentYear }) {
    const { year, income, expenses, savings, lent, carried } = summary;
    const [open, setOpen] = useState(() => new Set());
    const toggle = (key) => setOpen(prev => {
        const next = new Set(prev);
        if (!next.delete(key)) next.add(key);
        return next;
    });
    const empty = income.total === 0 && expenses.total === 0 && savings.total === 0 && carried === 0 && lent.values.every((v) => v === 0);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[17px] font-bold text-gray-900 tracking-tight">Visão anual</h2>
                    <div className="flex items-center gap-2">
                        <YearLink year={year - 1} enabled={year > firstYear} label={`Ver ${year - 1}`} d="M15.75 19.5L8.25 12l7.5-7.5" />
                        <span className="text-[14px] font-semibold text-gray-900 tabular-nums min-w-[44px] text-center">{year}</span>
                        <YearLink year={year + 1} enabled={year < currentYear} label={`Ver ${year + 1}`} d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </div>
                </div>
            }
        >
            <Head title={`Visão anual ${year}`} />
            <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8 py-5 pb-10 space-y-4">
                {empty ? (
                    <EmptySplit title={`Ainda não há registos em ${year}`} action={<Link href={route('dashboard')} className="btn-primary">Ir para o painel</Link>}>
                        Registe rendimentos e despesas, e aqui verá quanto do ano foi para cada parte, mês a mês.
                    </EmptySplit>
                ) : (
                    <>
                        <Overview summary={summary} />
                        <YearTable summary={summary} open={open} toggle={toggle} />
                        <MobileYear summary={summary} open={open} toggle={toggle} />
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
