import { focus, money } from '@/Components/Debts/ui';
import { Link } from '@inertiajs/react';

const signed = (v) => money(v).replace('-', '−');
const monthName = (key, offset = 0) => {
    const [year, month] = key.split('-').map(Number);
    return new Date(year, month - 1 + offset, 1).toLocaleDateString('pt-BR', { month: 'long' });
};

/** The money the user really has: what earlier months left, plus what came in, minus what went out. */
export default function WalletCard({ wallet, month, missing = 0, onAdd }) {
    const now = new Date();
    const isCurrent = month === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const { carried, income, spent, saved, lent, repaid, balance } = wallet;

    const lines = [
        [carried < 0 ? `Em falta desde ${monthName(month, -1)}` : `Veio de ${monthName(month, -1)}`, carried, true],
        ['Recebido neste mês', income, true],
        ['Gasto', -spent, true],
        ['Guardado na poupança', -saved],
        ['Emprestado a outros', -lent],
        ['Devolvido por outros', repaid],
    ].filter(([, value, always]) => always || value !== 0);

    return (
        <section aria-labelledby="wallet-title" className="bg-white rounded-xl border border-black/7 shadow-sm p-5 sm:p-6 grid gap-x-12 gap-y-5 md:grid-cols-2">
            <div className="flex flex-col items-start">
                <h3 id="wallet-title" className="text-[14px] text-gray-600">{isCurrent ? 'Na carteira agora' : `Na carteira no fim de ${monthName(month)}`}</h3>
                <p className={`text-[32px] leading-tight font-bold tracking-[-0.03em] tabular-nums ${balance < 0 ? 'text-red-700' : 'text-gray-900'}`}>{signed(balance)}</p>
                <p className="text-[14px] leading-relaxed text-gray-600 mt-1 max-w-[46ch]">
                    {balance < 0
                        ? 'Saiu mais do que entrou. Se falta registar algum rendimento, adicione-o para acertar o saldo.'
                        : `O que não gastar passa para ${monthName(month, 1)} e soma ao que receber.`}
                </p>
                {missing > 0 && (
                    <Link href={route('incomes.index')} className={`mt-2 min-h-[44px] inline-flex items-center rounded text-[14px] font-semibold text-brand-800 underline underline-offset-4 ${focus}`}>
                        {missing === 1 ? 'Falta registar 1 rendimento' : `Faltam registar ${missing} rendimentos`}
                    </Link>
                )}
                {onAdd && (
                    <button type="button" onClick={onAdd} className="mt-4 inline-flex items-center min-h-[44px] px-4 rounded-lg bg-brand-50 text-brand-800 text-[14px] font-semibold hover:bg-brand-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                        Adicionar dinheiro
                    </button>
                )}
            </div>
            <dl className="md:border-l md:border-gray-100 md:pl-12 space-y-2 text-[14px] self-center">
                {lines.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                        <dt className="text-gray-600">{label}</dt>
                        <dd className="font-semibold text-gray-900 tabular-nums whitespace-nowrap">{signed(value === 0 ? 0 : value)}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
