import { useState } from 'react';
import PayoffCalculator from '@/Components/Debts/PayoffCalculator';
import { fmtShort } from '@/lib/money';

const OWED = 45000;

/** The app's own payoff calculator, on an example debt. */
export default function DebtDemo() {
    const [monthly, setMonthly] = useState('5000');
    const now = new Date();
    const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    return (
        <div>
            <p className="text-[15px] text-gray-700">Exemplo: uma dívida de</p>
            <p className="text-[2.5rem] sm:text-[3.25rem] font-bold tracking-[-0.035em] leading-tight tabular-nums text-gray-900 mb-6">{fmtShort(OWED)}</p>
            <PayoffCalculator id="demo" remaining={OWED} start={start} monthly={monthly} onChange={setMonthly} />
        </div>
    );
}
