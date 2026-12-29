import SplitFields from '@/Components/SplitFields';
import { fmtShort } from '@/lib/money';
import { PARTS } from '@/lib/parts';
import { Link } from '@inertiajs/react';

const TONES = {
    good:    { bg: 'bg-brand-50',  fg: 'text-brand-800', d: 'M4.5 12.75l6 6 9-13.5' },
    warn:    { bg: 'bg-amber-50',  fg: 'text-amber-700', d: 'M12 6v6l4 2m5-2a9 9 0 11-18 0 9 9 0 0118 0z' },
    bad:     { bg: 'bg-red-50',    fg: 'text-red-600',   d: 'M12 8v5m0 3.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    neutral: { bg: 'bg-gray-100',  fg: 'text-gray-600',  d: 'M12 11v5.5M12 7.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
};

/** Answers "how is my month going?" in a sentence, then shows each part of the income and what is left in it. */
export default function MonthVerdict({ insights, bucketStatus, allocations, adjustHref = null }) {
    const { verdict, base_income: base, per_day: perDay, days_left: daysLeft, income, is_current: isCurrent } = insights;
    const tone = TONES[verdict.tone];

    const spent = Number(bucketStatus.necessidades.gasto) + Number(bucketStatus.desejos.gasto);
    const saved = Number(bucketStatus.economia.transferido);
    const left = base - spent - saved;

    const parts = Object.keys(PARTS).map((key) => {
        const saving = key === 'economia';
        const share = Number(allocations[key].percentual);
        const planned = Number(bucketStatus[key].alocado);
        const used = Number(saving ? bucketStatus[key].transferido : bucketStatus[key].gasto);
        const label = `${share}%`;

        if (planned <= 0) return { key, share, label, value: used > 0 ? fmtShort(used) : '', note: used > 0 ? (saving ? 'já guardados' : 'já gastos') : PARTS[key].hint };

        const rest = planned - used;
        const over = !saving && rest < 0;
        const value = saving
            ? (rest > 0 ? `${isCurrent ? 'Falta' : 'Faltou'} ${fmtShort(rest)}` : 'Completa')
            : over ? `Passou ${fmtShort(-rest)}` : `${isCurrent ? 'Restam' : 'Sobraram'} ${fmtShort(rest)}`;
        return { key, share, label, value, note: `${saving ? 'Guardou' : 'Gastou'} ${fmtShort(used).replace(' MT', '')} de ${fmtShort(planned).replace(' MT', '\u00a0MT')}`, used: used / planned, over };
    });

    return (
        <section aria-labelledby="verdict-title" className="bg-white rounded-xl border border-black/7 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start gap-5 lg:gap-10">
                <div className="flex gap-3.5 flex-1 min-w-0">
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${tone.bg} ${tone.fg}`}>
                        <svg aria-hidden="true" width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d={tone.d} />
                        </svg>
                    </span>
                    <div className="min-w-0">
                        <h3 id="verdict-title" className="text-[20px] leading-snug font-bold text-gray-900 tracking-tight text-balance">{verdict.title}</h3>
                        <p className="text-[14px] leading-relaxed text-gray-600 mt-1 max-w-[60ch]">{verdict.detail}</p>
                    </div>
                </div>

                {isCurrent && perDay !== null && (
                    <div className="lg:w-[230px] flex-shrink-0 pl-[50px] lg:pl-0">
                        <p className="text-[13px] text-gray-600">Pode gastar por dia</p>
                        <p className={`text-[22px] font-bold tabular-nums leading-tight ${perDay > 0 ? 'text-gray-900' : 'text-red-600'}`}>{fmtShort(perDay)}</p>
                        <p className="text-[12.5px] text-gray-500 mt-0.5">
                            {perDay > 0
                                ? `${daysLeft === 1 ? 'Hoje é o último dia' : `Nos ${daysLeft} dias que faltam`}, sem mexer na poupança`
                                : 'O valor previsto para gastos já acabou'}
                        </p>
                    </div>
                )}
            </div>

            <div className="px-5 sm:px-6 pb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[13px]">
                {base > 0 && (
                    <p className="text-gray-600">
                        Rendimento mensal <span className="whitespace-nowrap font-semibold text-gray-900 tabular-nums">{fmtShort(base)}</span>
                        {isCurrent && Number(income) < base && <span className="text-gray-600"> · recebeu {fmtShort(income)} até agora</span>}
                    </p>
                )}
                {base > 0 && (
                    <p className={`font-semibold tabular-nums ${left < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                        {left < 0 ? `${fmtShort(-left)} acima do rendimento${saved > 0 ? ', com a poupança' : ''}` : `Restam ${fmtShort(left)} deste rendimento`}
                    </p>
                )}
                {adjustHref && <Link href={adjustHref} className="ml-auto sm:ml-0 py-1 font-semibold text-brand-800 hover:underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700">Mudar a divisão</Link>}
            </div>
            <SplitFields label="Divisão do rendimento neste mês" parts={parts} />
        </section>
    );
}
