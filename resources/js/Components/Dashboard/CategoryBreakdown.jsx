import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { fmtShort } from '@/lib/money';

const VISIBLE = 6;

function Change({ category: c }) {
    if (c.previous === null) return <span className="text-gray-500">Nada nesse período</span>;
    if (Math.abs(c.change) < 1) return <span className="text-gray-500">Igual</span>;
    const up = c.change > 0;
    return <span className={up ? 'text-red-600' : 'text-brand-800'}>{fmtShort(Math.abs(c.change))} {up ? 'a mais' : 'a menos'}</span>;
}

/** Where the money went, ranked, against the same stretch of the previous month. */
export default function CategoryBreakdown({ insights, month, canOpen }) {
    const [showAll, setShowAll] = useState(false);
    const { categories, comparison_label: comparison } = insights;
    const max = Math.max(1, ...categories.map(c => c.amount));
    const shown = showAll ? categories : categories.slice(0, VISIBLE);

    return (
        <section aria-labelledby="categories-title" className="bg-white rounded-xl border border-black/7 shadow-sm p-5 sm:p-6">
            <h3 id="categories-title" className="text-[16px] font-bold text-gray-900">Para onde foi o dinheiro</h3>
            <p className="text-[13px] text-gray-500 mt-0.5 mb-3">Comparado com {comparison}</p>

            {categories.length === 0 ? (
                <p className="text-[13.5px] text-gray-600 py-6">Quando registrar despesas, verá aqui quais categorias levam mais dinheiro.</p>
            ) : (
                <ul className="-mx-2">
                    {shown.map(c => {
                        const Row = canOpen ? Link : 'div';
                        const props = canOpen ? { href: route('expenses.index', { month, categoria: c.category }) } : {};
                        return (
                            <li key={c.category}>
                                <Row {...props} className={`block px-2 py-2 rounded-lg ${canOpen ? 'hover:bg-gray-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700' : ''}`}>
                                    <span className="flex items-baseline justify-between gap-3 text-[14px]">
                                        <span className="font-medium text-gray-800 truncate">{c.label}</span>
                                        <span className="font-semibold text-gray-900 tabular-nums whitespace-nowrap">{fmtShort(c.amount)}</span>
                                    </span>
                                    <span aria-hidden="true" className="block h-1.5 rounded-full bg-gray-100 overflow-hidden my-1.5">
                                        <span className="block h-full rounded-full bg-gray-700" style={{ width: `${(c.amount / max) * 100}%` }} />
                                    </span>
                                    <span className="flex justify-between gap-3 text-[12.5px] tabular-nums">
                                        <span className="text-gray-500">{c.pct}% dos gastos</span>
                                        <Change category={c} />
                                    </span>
                                </Row>
                            </li>
                        );
                    })}
                </ul>
            )}

            {categories.length > VISIBLE && (
                <button type="button" onClick={() => setShowAll(v => !v)} aria-expanded={showAll}
                    className="mt-2 min-h-[40px] text-[13px] font-semibold text-brand-800 hover:underline">
                    {showAll ? 'Mostrar menos' : `Ver mais ${categories.length - VISIBLE} categorias`}
                </button>
            )}
        </section>
    );
}
