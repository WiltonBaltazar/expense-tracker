import { useState } from 'react';
import { MAX_MONTHS, monthYear, paymentFor, payoff } from '@/lib/debt';
import { fmtShort } from '@/lib/money';

const box = 'flex items-baseline rounded-lg border border-gray-500 bg-white px-3 focus-within:border-brand-800 focus-within:ring-2 focus-within:ring-brand-800/25';
const input = 'min-w-0 w-full border-0 bg-transparent p-0 h-11 text-[18px] font-semibold tabular-nums text-gray-900 placeholder:text-gray-500 focus:ring-0';

const plural = (n) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'mês' : 'meses'}`;

/** A round extra amount, about a quarter of the payment, to show what paying more would do. */
function extraFor(monthly) {
    const step = 10 ** Math.max(0, Math.floor(Math.log10(monthly)) - 1) * 5;
    return Math.max(1, Math.round((monthly * 0.25) / step) * step);
}

/** Set the monthly payment and read the end date, or set the months and read the payment. */
export default function PayoffCalculator({ id, remaining, start, monthly, onChange }) {
    const [typedMonths, setTypedMonths] = useState(null);
    const plan = payoff(remaining, monthly, start);
    const extra = plan ? extraFor(Number(monthly)) : 0;
    const faster = plan && payoff(remaining, Number(monthly) + extra, start);
    const saved = plan && faster ? plan.months - faster.months : 0;

    function changeMonths(text) {
        setTypedMonths(text);
        const months = Math.min(MAX_MONTHS, Math.floor(Number(text)));
        if (months >= 1) onChange(String(paymentFor(remaining, months)));
    }

    return (
        <div>
            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
                <div>
                    <label htmlFor={`${id}-monthly`} className="block text-[14px] font-medium text-gray-700 mb-1.5">Pagar por mês</label>
                    <div className={box}>
                        <input id={`${id}-monthly`} type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={monthly} onChange={(e) => onChange(e.target.value)} className={input} />
                        <span className="pl-2 text-[14px] text-gray-600">MT</span>
                    </div>
                </div>
                <div>
                    <label htmlFor={`${id}-months`} className="block text-[14px] font-medium text-gray-700 mb-1.5">Acabar em</label>
                    <div className={box}>
                        <input id={`${id}-months`} type="number" inputMode="numeric" min="1" max={MAX_MONTHS} step="1" placeholder="0"
                            value={typedMonths ?? (plan?.months ?? '')} onChange={(e) => changeMonths(e.target.value)} onBlur={() => setTypedMonths(null)} className={input} />
                        <span className="pl-2 text-[14px] text-gray-600">{plan?.months === 1 ? 'mês' : 'meses'}</span>
                    </div>
                </div>
            </div>

            <div aria-live="polite" className="mt-4 min-h-[5.5rem]">
                {plan ? (
                    <>
                        <p className="text-[20px] leading-snug font-bold tracking-[-0.015em] text-gray-900 text-balance">
                            {plan.end ? `Acaba de pagar em ${monthYear(plan.end)}` : 'Assim demora mais de 50 anos'}
                        </p>
                        <p className="text-[15px] leading-relaxed text-gray-700 mt-1">
                            {plan.months === 1
                                ? `Um só pagamento de ${fmtShort(plan.last)}.`
                                : `São ${plural(plan.months)}${plan.last < Number(monthly) ? `, com um último pagamento de ${fmtShort(plan.last)}` : ''}.`}
                            {saved > 0 && ` Com mais ${fmtShort(extra)} por mês, acaba ${plural(saved)} antes.`}
                        </p>
                    </>
                ) : (
                    <p className="text-[15px] leading-relaxed text-gray-700">Escreva quanto pode pagar por mês, ou em quantos meses quer acabar.</p>
                )}
            </div>
        </div>
    );
}
