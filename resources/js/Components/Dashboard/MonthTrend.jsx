import { Link } from '@inertiajs/react';
import { fmtShort } from '@/lib/money';

/** Income against spending for up to six months; each column opens its month. */
export default function MonthTrend({ insights, month }) {
    const { trend } = insights;
    const max = Math.max(1, ...trend.flatMap(t => [t.income, t.spent]));
    // Months without logged income say nothing about whether spending was covered
    const hasHistory = trend.filter(t => t.income > 0 || t.spent > 0).length > 1;
    const complete = trend.filter(t => t.income > 0 && t.month !== trend.at(-1).month);
    const short = complete.filter(t => t.spent > t.income).length;
    const average = complete.length ? complete.reduce((s, t) => s + t.income - t.spent, 0) / complete.length : 0;

    const summary = complete.length < 2
        ? 'Com mais meses registados, verá aqui se está a gastar menos do que ganha.'
        : short > 0
            ? `Gastou mais do que ganhou em ${short} dos ${complete.length} meses anteriores.`
            : `Nos meses anteriores sobraram, em média, ${fmtShort(average)} por mês.`;

    return (
        <section aria-labelledby="trend-title" className="bg-white rounded-xl border border-black/7 shadow-sm p-5 sm:p-6 flex flex-col">
            <div className="flex items-start justify-between gap-4">
                <h3 id="trend-title" className="text-[16px] font-bold text-gray-900">Ganhou e gastou</h3>
                <Link href={route('annual.index', { ano: month.slice(0, 4) })} className="text-[13px] font-semibold text-brand-800 hover:underline py-1 flex-shrink-0">Ver o ano</Link>
            </div>
            <p className="text-[13.5px] text-gray-600 mt-0.5">{summary}</p>

            {hasHistory && <><div className="flex flex-wrap gap-x-4 gap-y-1 mt-4 text-[12.5px] text-gray-600">
                <span className="flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-gray-300" />Rendimento</span>
                <span className="flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-brand-600" />Gasto</span>
                <span className="flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-red-500" />Gasto acima do rendimento</span>
            </div>

            <ul className="flex gap-1 mt-4 -mx-1 flex-1 min-h-[220px]">
                {trend.map(t => {
                    const balance = t.income - t.spent;
                    const active = t.month === month;
                    return (
                        <li key={t.month} className="flex-1 min-w-0 max-w-[96px]">
                            <Link href={route('dashboard', { month: t.month })} aria-current={active ? 'true' : undefined}
                                aria-label={`${t.label}: rendimento ${fmtShort(t.income)}, gasto ${fmtShort(t.spent)}, saldo ${fmtShort(balance)}`}
                                title={`Rendimento ${fmtShort(t.income)} · Gasto ${fmtShort(t.spent)}`}
                                className={`h-full flex flex-col rounded-lg px-1 pt-2 pb-1.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 ${active ? 'bg-gray-100' : 'hover:bg-gray-50'}`}>
                                <span className="flex-1 flex items-end justify-center gap-1">
                                    <span className="w-[34%] max-w-[18px] rounded-t bg-gray-300" style={{ height: `${(t.income / max) * 100}%` }} />
                                    <span className={`w-[34%] max-w-[18px] rounded-t ${t.income > 0 && balance < 0 ? 'bg-red-500' : 'bg-brand-600'}`} style={{ height: `${(t.spent / max) * 100}%` }} />
                                </span>
                                <span className={`text-center text-[12.5px] mt-2 ${active ? 'font-bold text-gray-900' : 'text-gray-600'}`}>{t.label}</span>
                                <span className={`text-center text-[11.5px] tabular-nums ${t.income > 0 && balance < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                                    {t.income > 0 ? `${balance < 0 ? '−' : '+'}${(Math.abs(balance) / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : '–'}
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul></>}
        </section>
    );
}
