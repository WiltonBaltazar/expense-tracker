import Modal from '@/Components/Modal';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

const RECORDS = [
    ['incomes', 'rendimento', 'rendimentos'],
    ['expenses', 'despesa', 'despesas'],
    ['goals', 'meta', 'metas'],
    ['savings', 'movimento de poupança', 'movimentos de poupança'],
    ['limits', 'limite por categoria', 'limites por categoria'],
    ['plans', 'plano de rendimento', 'planos de rendimento'],
    ['debts', 'dívida', 'dívidas'],
    ['loans', 'empréstimo a outros', 'empréstimos a outros'],
];

export default function ResetDataForm({ counts }) {
    const [confirming, setConfirming] = useState(false);
    const passwordInput = useRef(null);
    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({ password: '' });

    const items = RECORDS.filter(([key]) => counts[key] > 0)
        .map(([key, one, many]) => `${counts[key].toLocaleString('pt-BR')} ${counts[key] === 1 ? one : many}`);

    function close() {
        setConfirming(false);
        clearErrors();
        reset();
    }

    function submit(e) {
        e.preventDefault();
        destroy(route('settings.data.reset'), {
            preserveScroll: true,
            onSuccess: close,
            onError: () => { reset(); passwordInput.current?.focus(); },
        });
    }

    return (
        <div className="space-y-4">
        {items.length > 0 && (
            <div className="bg-white rounded-xl border border-black/7 shadow-sm p-6 sm:p-7">
                <h3 className="text-[15px] font-bold text-gray-900 mb-1">Guardar uma cópia</h3>
                <p className="text-[13.5px] text-gray-600 leading-relaxed">
                    Um ficheiro Excel com todos os seus registos e o resumo de cada ano.
                </p>
                <a href={route('settings.data.export')} className="mt-5 inline-flex items-center min-h-[40px] px-4 rounded-lg text-[13px] font-semibold text-brand-800 bg-brand-50 hover:bg-brand-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                    Exportar tudo para Excel
                </a>
            </div>
        )}
        <div className="bg-white rounded-xl border border-black/7 shadow-sm p-6 sm:p-7">
            <h3 className="text-[15px] font-bold text-gray-900 mb-1">Apagar todos os dados</h3>
            <p className="text-[13.5px] text-gray-600 leading-relaxed">
                Apaga rendimentos, despesas, dívidas, empréstimos, metas, poupança, limites e planos para recomeçar do zero. A sua conta, a subscrição e a divisão continuam iguais.
            </p>
            {items.length === 0 ? (
                <p className="text-[13.5px] font-medium text-gray-900 mt-4">Não há registos para apagar.</p>
            ) : (
                <button type="button" onClick={() => setConfirming(true)}
                    className="mt-5 min-h-[40px] px-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] font-semibold transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600">
                    Apagar todos os dados
                </button>
            )}

            <Modal show={confirming} onClose={close} maxWidth="md">
                <form onSubmit={submit} className="bg-white rounded-2xl p-6">
                    <h2 className="text-[17px] font-bold text-gray-900">Apagar todos os dados?</h2>
                    <p className="text-[13.5px] text-gray-600 mt-1">Isto não pode ser desfeito. Vai perder:</p>
                    <ul className="list-disc pl-5 mt-2 text-[13.5px] text-gray-900 space-y-0.5">
                        {items.map(i => <li key={i}>{i}</li>)}
                    </ul>
                    <p className="text-[13.5px] text-gray-600 mt-3">
                        Quer guardar primeiro? <a href={route('settings.data.export')} className="font-semibold text-brand-800 underline underline-offset-2">Exportar para Excel</a>
                    </p>
                    <label htmlFor="reset-password" className="block text-[13px] font-semibold text-gray-700 mt-5 mb-1.5">Confirme com a sua senha</label>
                    <input id="reset-password" ref={passwordInput} type="password" autoComplete="current-password" autoFocus
                        value={data.password} onChange={e => setData('password', e.target.value)}
                        aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'reset-error' : undefined}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-black/10 text-[14px] text-gray-900 focus:border-red-400 focus:ring-2 focus:ring-red-400/20" />
                    {errors.password && <p id="reset-error" role="alert" className="text-[12.5px] text-red-600 mt-1.5">{errors.password}</p>}
                    <div className="flex justify-end gap-2.5 mt-6">
                        <button type="button" onClick={close} className="btn-secondary text-[13px]">Cancelar</button>
                        <button type="submit" disabled={processing || !data.password}
                            className="px-4 py-2.5 rounded-lg bg-red-600 text-white text-[13px] font-semibold transition-colors hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600">
                            {processing ? 'A apagar...' : 'Apagar tudo'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
        </div>
    );
}
