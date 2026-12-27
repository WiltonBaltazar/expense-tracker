import { fmtShort } from '@/lib/money';

const TONES = {
    good:    { bg: 'bg-brand-50',  fg: 'text-brand-800', d: 'M4.5 12.75l6 6 9-13.5' },
    warn:    { bg: 'bg-amber-50',  fg: 'text-amber-700', d: 'M12 6v6l4 2m5-2a9 9 0 11-18 0 9 9 0 0118 0z' },
    bad:     { bg: 'bg-red-50',    fg: 'text-red-600',   d: 'M12 8v5m0 3.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    neutral: { bg: 'bg-gray-100',  fg: 'text-gray-600',  d: 'M12 11v5.5M12 7.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
};

/** Answers "how is my month going?" in a sentence, then shows where the income went. */
export default function MonthVerdict({ insights, bucketStatus }) {
    const { verdict, base_income: base, per_day: perDay, days_left: daysLeft, income, is_current: isCurrent } = insights;
    const tone = TONES[verdict.tone];

    const parts = [
        { label: 'Necessidades', value: Number(bucketStatus.necessidades.gasto), color: '#2563EB' },
        { label: 'Desejos',      value: Number(bucketStatus.desejos.gasto),      color: '#D97706' },
        { label: 'Poupado',      value: Number(bucketStatus.economia.transferido), color: '#00B679' },
    ];
    const used = parts.reduce((sum, p) => sum + p.value, 0);
    const left = base - used;
    const scale = Math.max(base, used);

    return (
        <section aria-labelledby="verdict-title" className="bg-white rounded-xl border border-black/7 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-start gap-5 lg:gap-10">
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

            {scale > 0 && (
                <div className="mt-6">
                    <div className="flex items-baseline justify-between gap-3 mb-2 text-[13px]">
                        <p className="text-gray-600">
                            Renda mensal <span className="whitespace-nowrap font-semibold text-gray-900 tabular-nums">{fmtShort(base)}</span>
                            {isCurrent && base > 0 && Number(income) < base && (
                                <span className="text-gray-500"> · recebeu {fmtShort(income)} até agora</span>
                            )}
                        </p>
                        {base > 0 && (
                            <p className={`font-semibold tabular-nums text-right ${left < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                                {left < 0 ? `${fmtShort(-left)} acima da renda${parts[2].value > 0 ? ', com a poupança' : ''}` : `Restam ${fmtShort(left)} desta renda`}
                            </p>
                        )}
                    </div>
                    <div className="relative">
                        <div aria-hidden="true" className="flex gap-0.5 h-3 rounded-full overflow-hidden bg-gray-100">
                            {parts.filter(p => p.value > 0).map(p => (
                                <div key={p.label} style={{ width: `${(p.value / scale) * 100}%`, background: p.color }} />
                            ))}
                        </div>
                        {left < 0 && base > 0 && (
                            <div aria-hidden="true" className="absolute -top-1 -bottom-1 w-0.5 bg-gray-900" style={{ left: `${(base / scale) * 100}%` }} />
                        )}
                    </div>
                    <dl className="flex flex-wrap gap-x-6 gap-y-1.5 mt-3 text-[13px]">
                        {parts.map(p => (
                            <div key={p.label} className="flex items-center gap-1.5">
                                <span aria-hidden="true" className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                                <dt className="text-gray-600">{p.label}</dt>
                                <dd className="font-semibold text-gray-900 tabular-nums">{fmtShort(p.value)}</dd>
                            </div>
                        ))}
                        {left < 0 && base > 0 && (
                            <div className="flex items-center gap-1.5 text-gray-600">
                                <span aria-hidden="true" className="w-0.5 h-3 bg-gray-900" />
                                <dt>Limite da renda</dt><dd className="sr-only">{fmtShort(base)}</dd>
                            </div>
                        )}
                    </dl>
                </div>
            )}
        </section>
    );
}
