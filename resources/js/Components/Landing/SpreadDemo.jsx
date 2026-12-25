import { useState } from 'react';
import { focus } from '@/Components/Landing/styles';
import { longestSpread, simulate } from '@/lib/incomePlan';
import { fmtShort } from '@/lib/money';

const NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto'];
const PLAN = { amount: 120000, start: '2027-01', wantsPct: 30, savingsPct: 20, otherIncome: 0 };
// February carries the school enrolment on top of the usual bills
const BILLS = Object.fromEntries(NAMES.map((_, i) => [`2027-0${i + 1}`, i === 1 ? 14000 : 11500]));
const MAX = NAMES.length;
const BEST = longestSpread(PLAN, BILLS, MAX);

const num = (v) => Math.round(v).toLocaleString('pt-BR').replace('-', '−');

/** The planner's own simulation, run on an example payment. */
export default function SpreadDemo() {
    const [months, setMonths] = useState(6);
    const { rows, saved, short } = simulate({ ...PLAN, months }, BILLS);
    const first = rows[0];

    return (
        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-16 gap-y-8 mt-10 sm:mt-14">
            <div>
                <p className="text-[15px] text-gray-700">Exemplo: um pagamento de</p>
                <p className="text-[2.5rem] sm:text-[3.25rem] font-bold tracking-[-0.035em] leading-tight tabular-nums text-gray-900">{fmtShort(PLAN.amount)}</p>

                <div className="mt-6 flex items-baseline justify-between gap-4">
                    <label htmlFor="spread" className="text-[16px] font-medium text-gray-900">Fazer durar</label>
                    <output htmlFor="spread" className="text-[20px] font-bold tabular-nums text-gray-900">{months} meses</output>
                </div>
                <input id="spread" type="range" min="2" max={MAX} value={months} aria-valuetext={`${months} meses`} onChange={(e) => setMonths(Number(e.target.value))}
                    style={{ accentColor: '#006B47' }} className={`w-full h-11 cursor-pointer rounded ${focus}`} />

                <div aria-live="polite" className="mt-4 lg:min-h-[8.5rem]">
                    <p className="text-[20px] leading-snug font-bold tracking-[-0.015em] text-gray-900 text-balance">
                        {short.length > 0
                            ? `Em ${months} meses, este dinheiro não chega para as contas`
                            : `Pode usar ${fmtShort(first.share - first.save)} e guardar ${fmtShort(first.save)} por mês`}
                    </p>
                    <p className="text-[16px] leading-relaxed text-gray-700 mt-1.5">
                        {short.length > 0
                            ? `Faltam ${fmtShort(-Math.min(...short.map((r) => r.free)))} no mês mais apertado. O máximo que cobre todas as contas é de ${BEST} meses.`
                            : `No fim terá guardado ${fmtShort(saved)}, com as contas destes ${months} meses pagas.`}
                    </p>
                </div>
            </div>

            <div>
                <table className="w-full text-[15px] sm:text-[16px] tabular-nums">
                    <caption className="sr-only">Exemplo de divisão de {fmtShort(PLAN.amount)} por {months} meses, em Meticais</caption>
                    <thead>
                        <tr className="text-[14px] text-gray-700 border-b border-brand-900/40">
                            <th scope="col" className="text-left font-medium pb-3 align-bottom">Mês</th>
                            <th scope="col" className="hidden sm:table-cell text-right font-medium pb-3 pl-3 align-bottom">Desta renda</th>
                            <th scope="col" className="text-right font-medium pb-3 pl-3 align-bottom">Guardar</th>
                            <th scope="col" className="text-right font-medium pb-3 pl-3 align-bottom">Contas fixas</th>
                            <th scope="col" className="text-right font-medium pb-3 pl-3 align-bottom">Fica para gastar</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r, i) => (
                            <tr key={r.key} className="border-b border-brand-900/15 text-gray-700">
                                <th scope="row" className="text-left font-semibold text-gray-900 py-3.5">{NAMES[i]}</th>
                                <td className="hidden sm:table-cell text-right py-3.5 pl-3">{num(r.share)}</td>
                                <td className="text-right py-3.5 pl-3">{num(r.save)}</td>
                                <td className="text-right py-3.5 pl-3">{num(r.bills)}</td>
                                <td className={`text-right font-bold py-3.5 pl-3 ${r.free < 0 ? 'text-red-700' : 'text-gray-900'}`}>{num(r.free)}</td>
                            </tr>
                        ))}
                        {NAMES.slice(months).map((name, i) => (
                            <tr key={name} className="border-b border-brand-900/15 text-gray-600">
                                <th scope="row" className="text-left font-normal py-3.5">{name}</th>
                                <td className="hidden sm:table-cell" />
                                <td />
                                <td className="text-right py-3.5 pl-3">{num(BILLS[`2027-0${months + i + 1}`])}</td>
                                <td className="text-right py-3.5 pl-3">não coberto</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
