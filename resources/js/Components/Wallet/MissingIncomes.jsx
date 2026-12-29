import { FieldError, Sheet, card, field, filled, money, quiet, tinted } from '@/Components/Debts/ui';
import Modal from '@/Components/Modal';
import { SOURCE_LABELS } from '@/lib/catalog';
import { monthLabel } from '@/lib/month';
import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const sourceName = (group) => SOURCE_LABELS[group.source] ?? group.source;

function ReviewForm({ group, onClose }) {
    const { data, setData, post, transform, processing, errors } = useForm({ rows: group.entries.map((e) => ({ ...e, received: true })) });
    const chosen = data.rows.filter((r) => r.received);
    const total = chosen.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const ids = { source: group.source, frequency: group.frequency };
    const options = { preserveScroll: true, onSuccess: onClose };
    const change = (index, values) => setData('rows', data.rows.map((r, i) => (i === index ? { ...r, ...values } : r)));

    function submit(e) {
        e.preventDefault();
        transform(({ rows }) => ({ ...ids, entries: rows.filter((r) => r.received).map(({ income_id, month, amount }) => ({ income_id, month, amount })) }));
        post(route('incomes.missing.store'), options);
    }

    return (
        <Sheet title={`${sourceName(group)}: que meses recebeu?`} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <p className="text-[14px] text-gray-600">Desmarque os meses em que não recebeu e corrija os valores que foram diferentes.</p>
                <ul className="max-h-[45vh] overflow-y-auto divide-y divide-gray-100 border-y border-gray-100">
                    {data.rows.map((r, i) => {
                        const name = `${monthLabel(r.month)}${r.name ? `, ${r.name}` : ''}`;
                        return (
                            <li key={`${r.income_id}-${r.month}`} className="flex items-center gap-3 py-1.5 pr-1">
                                <label className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-[14px] text-gray-900 cursor-pointer">
                                    <input type="checkbox" checked={r.received} onChange={(e) => change(i, { received: e.target.checked })} className="ml-1 w-5 h-5 rounded border-gray-400 text-brand-800 focus:ring-brand-700" />
                                    <span className="min-w-0 break-words first-letter:uppercase">{name}</span>
                                </label>
                                <input type="number" inputMode="decimal" min="0.01" step="0.01" required={r.received} disabled={!r.received} value={r.amount} onChange={(e) => change(i, { amount: e.target.value })} aria-label={`Valor em MT, ${name}`} className={`${field} !w-[120px] text-right tabular-nums disabled:opacity-40`} />
                            </li>
                        );
                    })}
                </ul>
                <FieldError id="missing-error">{Object.values(errors)[0]}</FieldError>
                <button type="submit" disabled={processing} className={`${filled} w-full`}>
                    {processing ? 'A guardar...' : chosen.length === 0 ? 'Não recebi em nenhum destes meses' : `Registar ${money(total)}`}
                </button>
                <div className="border-t border-gray-100 pt-3">
                    <p className="text-[13px] text-gray-600">Já não tem este rendimento? Nenhum destes meses será registado e ele deixa de contar no seu plano.</p>
                    <button type="button" disabled={processing} onClick={() => router.post(route('incomes.missing.stop'), ids, options)} className={`${quiet} -ml-2 text-red-700`}>Já não recebo este rendimento</button>
                </div>
            </form>
        </Sheet>
    );
}

/** Regular income with months never registered. Without them the wallet looks emptier than it is. */
export default function MissingIncomes({ groups }) {
    const [group, setGroup] = useState(null);
    const [visible, setVisible] = useState(false);
    const close = () => setVisible(false);

    return (
        <>
            {groups.length > 0 && (
                <section aria-labelledby="missing-title" className={`${card} mb-4`}>
                    <div className="px-5 sm:px-6 pt-5 pb-4">
                        <h3 id="missing-title" className="text-[17px] font-bold text-gray-900">Há rendimentos por registar</h3>
                        <p className="text-[14px] text-gray-600 mt-0.5 max-w-[70ch]">As contas fixas repetem-se sozinhas, mas o rendimento só conta depois de registado. Sem estes meses, a carteira mostra menos do que tem.</p>
                    </div>
                    <ul>
                        {groups.map((g) => {
                            const months = [...new Set(g.entries.map((e) => e.month))];
                            return (
                                <li key={`${g.source}-${g.frequency}`} className="border-t border-gray-100 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                                    <div className="min-w-0">
                                        <p className="text-[15px] font-bold text-gray-900">{sourceName(g)}</p>
                                        <p className="text-[14px] text-gray-600">{months.length === 1 ? `Falta ${monthLabel(months[0])}` : `Faltam ${months.length} meses, de ${monthLabel(months[0])} a ${monthLabel(months.at(-1))}`}</p>
                                    </div>
                                    <button type="button" onClick={() => { setGroup(g); setVisible(true); }} aria-label={`Rever ${sourceName(g)}`} className={`${tinted} w-full sm:w-auto`}>Rever e registar</button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
            <Modal show={visible} onClose={close} maxWidth="md">
                {group && <ReviewForm key={`${group.source}-${group.frequency}`} group={group} onClose={close} />}
            </Modal>
        </>
    );
}
