import { FieldError, Sheet, field, filled, label, quiet } from '@/Components/Debts/ui';
import { currentMonthKey, monthLabel, monthRange } from '@/lib/month';
import { router, useForm } from '@inertiajs/react';

/** Removing a bill that repeats: usually it stopped, and the months already paid must stay. */
export default function EndRecurring({ expense, onClose }) {
    const start = expense.spent_at.slice(0, 7);
    const now = currentMonthKey();
    const months = monthRange(start, start > now ? start : now).reverse();
    const { data, setData, put, processing, errors } = useForm({ last_month: months[0] });
    const options = { preserveScroll: true, onSuccess: onClose };

    function submit(e) {
        e.preventDefault();
        put(route('expenses.end', expense.id), options);
    }

    return (
        <Sheet title={`Terminar: ${expense.description}`} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="end-month" className={label}>Último mês que pagou</label>
                    <select id="end-month" value={data.last_month} onChange={(e) => setData('last_month', e.target.value)} aria-describedby="end-hint end-error" className={field}>
                        {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
                    </select>
                    <p id="end-hint" className="text-[13px] text-gray-600 mt-1">Até esse mês nada muda. Depois, deixa de contar.</p>
                    <FieldError id="end-error">{errors.last_month}</FieldError>
                </div>
                <button type="submit" disabled={processing} className={`${filled} w-full`}>{processing ? 'A guardar...' : 'Terminar despesa'}</button>
                <div className="border-t border-gray-100 pt-3">
                    <p className="text-[13px] text-gray-600">Registou por engano? Apagar remove-a de todos os meses e muda o saldo da carteira.</p>
                    <button type="button" disabled={processing} onClick={() => router.delete(route('expenses.destroy', expense.id), options)} className={`${quiet} -ml-2 text-red-700`}>Apagar de todos os meses</button>
                </div>
            </form>
        </Sheet>
    );
}
