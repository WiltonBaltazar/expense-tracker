import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

const FEATURE = { limit: 'expenses', expenses: 'expenses', savings: 'savings_wallet', income: 'incomes', goals: 'goals' };

const actionCls = 'inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-lg text-[13px] font-semibold text-brand-800 bg-brand-50 hover:bg-brand-100 transition-colors disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700';

function ActionControl({ action, month, onSave, onIncome }) {
    const [busy, setBusy] = useState(false);

    if (action.type === 'limit') {
        return (
            <button type="button" disabled={busy} className={actionCls}
                onClick={() => router.post(route('budgets.store'),
                    { category: action.category, monthly_limit: action.amount },
                    { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) })}>
                {busy ? 'A guardar...' : action.label}
            </button>
        );
    }
    if (action.type === 'savings') return <button type="button" className={actionCls} onClick={() => onSave(action.amount)}>{action.label}</button>;
    if (action.type === 'income') return <button type="button" className={actionCls} onClick={onIncome}>{action.label}</button>;

    const href = {
        expenses: () => route('expenses.index', {
            month,
            ...(action.category && { categoria: action.category }),
            ...(action.bucket && { bucket: action.bucket }),
        }),
        settings: () => route('settings.edit'),
        goals: () => route('goals.index'),
    }[action.type]();

    return <Link href={href} className={actionCls}>{action.label}</Link>;
}

/** What to change, biggest impact first, each with a control that does it. */
export default function ActionList({ insights, month, hasFeature, onSave, onIncome }) {
    const { actions, wins, is_current: isCurrent } = insights;
    if (actions.length === 0 && wins.length === 0) return null;

    return (
        <section aria-labelledby="actions-title" className="bg-white rounded-xl border border-black/7 shadow-sm">
            <div className="px-5 sm:px-6 pt-5 pb-1">
                <h3 id="actions-title" className="text-[16px] font-bold text-gray-900">
                    {actions.length === 0 ? 'Continue assim' : isCurrent ? 'O que pode melhorar' : 'O que podia ter sido melhor'}
                </h3>
                {actions.length > 1 && <p className="text-[13px] text-gray-500 mt-0.5">Por ordem do que mais pesa no seu bolso</p>}
            </div>

            {actions.length > 0 && (
                <ul className="px-5 sm:px-6 divide-y divide-gray-100">
                    {actions.map(a => (
                        <li key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                            <div className="flex-1 min-w-0">
                                <p className="text-[14.5px] font-semibold text-gray-900">{a.title}</p>
                                <p className="text-[13.5px] leading-relaxed text-gray-600 mt-0.5 max-w-[70ch]">{a.detail}</p>
                            </div>
                            {hasFeature(FEATURE[a.type]) && (
                                <div className="flex-shrink-0"><ActionControl action={a} month={month} onSave={onSave} onIncome={onIncome} /></div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {wins.length > 0 && (
                <div className="px-5 sm:px-6 py-4 border-t border-gray-100">
                    <h4 className="text-[13.5px] font-semibold text-gray-900 mb-2">O que correu bem</h4>
                    <ul className="space-y-1.5">
                        {wins.map(w => (
                            <li key={w} className="flex items-start gap-2 text-[13.5px] text-gray-600">
                                <svg aria-hidden="true" className="text-brand-700 flex-shrink-0 mt-[3px]" width="14" height="14" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                                {w}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}
