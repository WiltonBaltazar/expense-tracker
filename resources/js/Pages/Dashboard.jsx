import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import MonthSelector from '@/Components/MonthSelector';
import FlashToast from '@/Components/FlashToast';
import ActionList from '@/Components/Dashboard/ActionList';
import CategoryBreakdown from '@/Components/Dashboard/CategoryBreakdown';
import MonthTrend from '@/Components/Dashboard/MonthTrend';
import MonthVerdict from '@/Components/Dashboard/MonthVerdict';
import { LoanForm } from '@/Components/Debts/Loans';
import WalletCard from '@/Components/Wallet/WalletCard';
import { CategoryOptions, SOURCE_LABELS, categoryLabel, frequencyForSource } from '@/lib/catalog';
import { fmtShort } from '@/lib/money';
import { Head, Link, useForm, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getStaggerMotionProps, staggerItem } from '@/lib/motion';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

const fmt  = (v) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + ' MT';
const fmtN = (v) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

const FREQ_LABELS   = { semanal: 'Semanal', quinzenal: 'Quinzenal', mensal: 'Mensal', bimestral: 'Bimestral', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual', unico: 'Único' };

const inputCls = 'w-full px-3 py-2 rounded-lg bg-gray-50 border border-black/10 text-gray-900 text-[13px] outline-none focus:border-[#00B679]/50 focus:ring-2 focus:ring-[#00B679]/10 focus:bg-white transition-colors';

const CloseBtn = ({ onClose }) => (
    <button type="button" onClick={onClose} aria-label="Fechar" className="text-gray-500 hover:text-gray-800 transition-colors p-2 -m-1 rounded">
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
    </button>
);

// ── Quick Expense Modal ───────────────────────────────────────────────────────
function QuickExpenseModal({ show, onClose }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        description: '',
        amount: '',
        category: 'Alimentacao',
        bucket: 'necessidades',
        spent_at: new Date().toISOString().slice(0, 10),
        is_recurring: false,
        frequency: 'mensal',
    });

    function handleSubmit(e) {
        e.preventDefault();
        post(route('expenses.store'), { onSuccess: () => { reset(); onClose(); } });
    }

    return (
        <Modal show={show} onClose={onClose} maxWidth="lg">
            <div className="bg-white rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-[16px] font-bold text-gray-900">Nova Despesa</h3>
                    <CloseBtn onClose={onClose} />
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Descrição</label>
                            <input type="text" value={data.description} onChange={e => setData('description', e.target.value)} className={inputCls} placeholder="Ex: Supermercado, Netflix..." autoFocus />
                            {errors.description && <p className="text-[11px] text-red-500 mt-1">{errors.description}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Valor (MT)</label>
                            <input type="number" step="0.01" value={data.amount} onChange={e => setData('amount', e.target.value)} className={inputCls} placeholder="0.00" />
                            {errors.amount && <p className="text-[11px] text-red-500 mt-1">{errors.amount}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Categoria</label>
                            <select value={data.category} onChange={e => setData('category', e.target.value)} className={inputCls}>
                                <CategoryOptions />
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Bucket</label>
                            <div className="grid grid-cols-2 gap-2">
                                {['necessidades', 'desejos'].map(b => {
                                    const active = data.bucket === b;
                                    const color = b === 'necessidades' ? '#2563EB' : '#D97706';
                                    return (
                                        <button key={b} type="button" onClick={() => setData('bucket', b)}
                                            className="py-2 rounded-lg text-[12px] font-semibold transition-all duration-150 cursor-pointer border-2"
                                            style={{ borderColor: active ? color : 'rgba(0,0,0,0.1)', background: active ? color + '12' : 'transparent', color: active ? color : '#6B7280' }}>
                                            {b === 'necessidades' ? 'Necessidades' : 'Desejos'}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Data</label>
                            <input type="date" value={data.spent_at} onChange={e => setData('spent_at', e.target.value)} className={inputCls} />
                            {errors.spent_at && <p className="text-[11px] text-red-500 mt-1">{errors.spent_at}</p>}
                        </div>
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="btn-secondary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            Cancelar
                        </button>
                        <button type="submit" disabled={processing} className="btn-primary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                            {processing ? 'Salvando...' : 'Salvar Despesa'}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}

// ── Quick Income Modal ───────────────────────────────────────────────────────
function QuickIncomeModal({ show, onClose }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        source: 'salario',
        amount: '',
        frequency: 'mensal',
        description: '',
        received_at: new Date().toISOString().slice(0, 10),
    });

    function handleSubmit(e) {
        e.preventDefault();
        post(route('incomes.store'), {
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    }

    return (
        <Modal show={show} onClose={onClose} maxWidth="lg">
            <div className="bg-white rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-[16px] font-bold text-gray-900">Nova Renda</h3>
                    <CloseBtn onClose={onClose} />
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Fonte</label>
                            <select value={data.source} onChange={e => setData(d => ({ ...d, source: e.target.value, frequency: frequencyForSource(e.target.value, d.frequency) }))} className={inputCls}>
                                {Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                            {errors.source && <p className="text-[11px] text-red-500 mt-1">{errors.source}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Valor (MT)</label>
                            <input type="number" step="0.01" value={data.amount} onChange={e => setData('amount', e.target.value)} className={inputCls} placeholder="0.00" />
                            {errors.amount && <p className="text-[11px] text-red-500 mt-1">{errors.amount}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Frequência</label>
                            <select value={data.frequency} onChange={e => setData('frequency', e.target.value)} className={inputCls}>
                                {Object.entries(FREQ_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                            {errors.frequency && <p className="text-[11px] text-red-500 mt-1">{errors.frequency}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Data</label>
                            <input type="date" value={data.received_at} onChange={e => setData('received_at', e.target.value)} className={inputCls} />
                            {errors.received_at && <p className="text-[11px] text-red-500 mt-1">{errors.received_at}</p>}
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Descrição</label>
                            <input type="text" value={data.description} onChange={e => setData('description', e.target.value)} className={inputCls} placeholder="Opcional" />
                        </div>
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="btn-secondary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            Cancelar
                        </button>
                        <button type="submit" disabled={processing} className="btn-primary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                            {processing ? 'Salvando...' : 'Salvar Renda'}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}

// ── Quick Goal Modal ─────────────────────────────────────────────────────────
function QuickGoalModal({ show, onClose }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        target_amount: '',
        current_amount: '0',
        deadline: '',
    });

    function handleSubmit(e) {
        e.preventDefault();
        post(route('goals.store'), {
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    }

    return (
        <Modal show={show} onClose={onClose} maxWidth="md">
            <div className="bg-white rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-[16px] font-bold text-gray-900">Nova Meta</h3>
                    <CloseBtn onClose={onClose} />
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Nome da Meta</label>
                            <input type="text" value={data.name} onChange={e => setData('name', e.target.value)} className={inputCls} placeholder="Ex: Viagem, Reserva..." />
                            {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Valor Alvo (MT)</label>
                            <input type="number" step="0.01" value={data.target_amount} onChange={e => setData('target_amount', e.target.value)} className={inputCls} placeholder="0.00" />
                            {errors.target_amount && <p className="text-[11px] text-red-500 mt-1">{errors.target_amount}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Valor Atual (MT)</label>
                            <input type="number" step="0.01" value={data.current_amount} onChange={e => setData('current_amount', e.target.value)} className={inputCls} placeholder="0.00" />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Prazo (opcional)</label>
                            <input type="date" value={data.deadline} onChange={e => setData('deadline', e.target.value)} className={inputCls} />
                            {errors.deadline && <p className="text-[11px] text-red-500 mt-1">{errors.deadline}</p>}
                        </div>
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="btn-secondary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            Cancelar
                        </button>
                        <button type="submit" disabled={processing} className="btn-primary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                            {processing ? 'Salvando...' : 'Salvar Meta'}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}

// ── Savings Transfer Modal ────────────────────────────────────────────────────
function SavingsTransferModal({ show, onClose, suggestedAmount = '' }) {
    const { data, setData, post, processing, reset } = useForm({
        amount: suggestedAmount, note: '', transferred_at: new Date().toISOString().slice(0, 10),
    });

    function handleSubmit(e) {
        e.preventDefault();
        post(route('savings.store'), { onSuccess: () => { reset(); onClose(); } });
    }

    return (
        <Modal show={show} onClose={onClose} maxWidth="md">
            <div className="bg-white rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                    <div>
                        <h3 className="text-[16px] font-bold text-gray-900">Transferir para Poupança</h3>
                        <p className="text-[12px] text-gray-400 mt-0.5">O valor ficará disponível para suas metas</p>
                    </div>
                    <CloseBtn onClose={onClose} />
                </div>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Valor (MT)</label>
                        <input type="number" min="0.01" step="0.01" placeholder="0.00" value={data.amount} onChange={e => setData('amount', e.target.value)} required className={inputCls} autoFocus />
                    </div>
                    <div>
                        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Data</label>
                        <input type="date" value={data.transferred_at} onChange={e => setData('transferred_at', e.target.value)} required className={inputCls} />
                    </div>
                    <div>
                        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Nota (opcional)</label>
                        <input type="text" placeholder="Ex: Bónus de fim de ano..." value={data.note} onChange={e => setData('note', e.target.value)} className={inputCls} />
                    </div>
                    <div className="pt-2 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="btn-secondary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            Cancelar
                        </button>
                        <button type="submit" disabled={processing} className="btn-primary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
                            {processing ? 'Registrando...' : 'Registrar Transferência'}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}

// ── Budget buckets ────────────────────────────────────────────────────────────
function BucketPanel({ allocations, bucketStatus, isCurrent }) {
    const buckets = [
        { key: 'necessidades', label: 'Necessidades', hint: 'O que não dá para adiar: casa, comida, transporte, saúde', color: '#2563EB', used: bucketStatus.necessidades.gasto },
        { key: 'desejos',      label: 'Desejos',      hint: 'O que dá prazer mas pode esperar: restaurantes, lazer, roupa', color: '#D97706', used: bucketStatus.desejos.gasto },
        { key: 'economia',     label: 'Economia',     hint: 'O que guarda para metas e imprevistos', color: '#00B679', used: bucketStatus.economia.transferido, saving: true },
    ];

    return (
        <section aria-labelledby="plan-title" className="bg-white rounded-xl border border-black/7 shadow-sm">
            <div className="px-5 sm:px-6 pt-5 pb-1 flex items-start justify-between gap-4">
                <div>
                    <h3 id="plan-title" className="text-[16px] font-bold text-gray-900">O seu plano</h3>
                    <p className="text-[13px] text-gray-500 mt-0.5">Como a renda se divide entre três destinos</p>
                </div>
                <Link href={route('settings.edit')} className="text-[13px] font-semibold text-brand-800 hover:underline py-1 flex-shrink-0">Ajustar</Link>
            </div>
            <div className="px-5 sm:px-6 divide-y divide-gray-100">
                {buckets.map(b => {
                    const planned = Number(bucketStatus[b.key].alocado);
                    const used = Number(b.used);
                    const left = planned - used;
                    const over = left < 0 && !b.saving;
                    const status = b.saving
                        ? (left > 0 ? `${isCurrent ? 'Falta' : 'Faltou'} guardar ${fmtShort(left)}` : 'Objetivo cumprido')
                        : (over ? `Passou ${fmtShort(-left)}` : `${isCurrent ? 'Restam' : 'Sobraram'} ${fmtShort(left)}`);
                    return (
                        <div key={b.key} className="py-4">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                                <p className="text-[14.5px] font-semibold text-gray-900">
                                    {b.label} <span className="font-normal text-gray-500">{Number(allocations[b.key].percentual)}%</span>
                                </p>
                                {planned > 0 && <p className={`text-[14px] font-semibold tabular-nums ${over ? 'text-red-600' : 'text-gray-900'}`}>{status}</p>}
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 mt-0.5 text-[13px] text-gray-500">
                                <p>{b.hint}</p>
                                <p className="tabular-nums">{fmtShort(used)} de {fmtShort(planned)}</p>
                            </div>
                            <div aria-hidden="true" className="h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2.5">
                                <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${planned > 0 ? Math.min(100, (used / planned) * 100) : 0}%`, background: over ? '#DC2626' : b.color }} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

// ── Savings card (modal-based) ────────────────────────────────────────────────
function SavingsCard({ economia, savingsTransfers, onAddSaving }) {
    function handleDelete(id) {
        router.delete(route('savings.destroy', id), { preserveScroll: true });
    }

    const pct    = economia.alocado > 0 ? Math.min(100, Math.round((economia.transferido / economia.alocado) * 100)) : 0;

    return (
        <div className="bg-white rounded-xl border border-black/7 shadow-sm">
            <div className="px-5 py-3.5 border-b border-black/6 flex items-center justify-between">
                <span className="text-[13px] font-semibold text-gray-900">Transferências para Economia</span>
                <button onClick={onAddSaving} className="text-[12px] font-semibold text-brand-800 bg-[#00B679]/8 border-none rounded-md px-3 py-1 cursor-pointer hover:bg-[#00B679]/15 transition-colors">
                    + Registrar
                </button>
            </div>

            <div className="px-5 py-3.5">
                <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[12px] text-gray-500 font-mono">
                        <span className="text-brand-800">{fmt(economia.transferido)}</span>
                        <span className="text-gray-300 mx-1">/</span>
                        {fmt(economia.alocado)}
                    </span>
                    <span className="text-[12px] font-semibold text-gray-500">{pct}% transferido</span>
                </div>
                <div className="h-1.5 bg-black/5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: '#00B679' }} />
                </div>
            </div>

            {savingsTransfers.length > 0 && (
                <div className="px-5 pb-3 space-y-0">
                    {savingsTransfers.map(t => (
                        <div key={t.id} className="flex items-center justify-between py-2 border-b border-black/4 last:border-0">
                            <div className="min-w-0">
                                <span className="font-mono text-[12.5px] font-semibold text-brand-800">{fmt(t.amount)}</span>
                                {t.note && <span className="text-[11px] text-gray-500 ml-2">{t.note}</span>}
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                                <span className="text-[11px] text-gray-500">{new Date(t.transferred_at).toLocaleDateString('pt-BR')}</span>
                                <button onClick={() => handleDelete(t.id)} aria-label={`Remover transferência de ${fmt(t.amount)}`} className="text-gray-500 hover:text-red-600 transition-colors p-2.5 -mr-2.5 rounded">
                                    <svg width="12" height="12" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Weekly budget ─────────────────────────────────────────────────────────────
function WeeklyCard({ weeklyBudget }) {
    const { allowance, spent, remaining, pct_spent, week_start, week_end } = weeklyBudget;
    const isOver   = remaining < 0;
    const barColor = pct_spent >= 100 ? '#EF4444' : pct_spent >= 80 ? '#D97706' : '#00B679';

    return (
        <div className="bg-white rounded-xl border border-black/7 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
                <div>
                    <p className="text-[13.5px] font-semibold text-gray-900">Orçamento Semanal · Desejos</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">{week_start} – {week_end}</p>
                </div>
                <span className={`text-[10.5px] font-semibold px-2.5 py-1 rounded-full ${isOver ? 'bg-red-50 text-red-600' : 'bg-green-50 text-brand-800'}`}>
                    {isOver ? 'Excedido' : `${pct_spent}% usado`}
                </span>
            </div>

            <div className="h-1.5 bg-black/5 rounded-full overflow-hidden mb-3">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, pct_spent)}%`, background: barColor }} />
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
                {[
                    { lbl: 'Semanal',  val: allowance,           negative: false, clr: 'text-gray-700' },
                    { lbl: 'Gasto',    val: spent,               negative: true,  clr: 'text-red-600' },
                    { lbl: 'Restante', val: Math.abs(remaining), negative: false, clr: isOver ? 'text-red-600' : 'text-brand-800' },
                ].map(d => (
                    <div key={d.lbl}>
                        <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mb-1">{d.lbl}</p>
                        <p className={`font-mono text-[12.5px] font-semibold ${d.clr}`}>
                            {d.negative ? '- ' : ''}{fmtN(d.val)}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Goal item ─────────────────────────────────────────────────────────────────
function GoalItem({ goal }) {
    return (
        <div className="flex items-center gap-3 py-2.5 border-b border-black/5 last:border-0">
            <div className="w-9 h-9 rounded-full bg-[#00B679]/10 flex items-center justify-center flex-shrink-0">
                <span className="text-[11.5px] font-bold text-brand-800">{goal.progresso}%</span>
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[13.5px] font-medium text-gray-800 truncate">{goal.name}</p>
                <div className="h-1.5 bg-black/5 rounded-full overflow-hidden mt-1.5">
                    <div className="h-full rounded-full transition-all duration-500 bg-[#00B679]" style={{ width: `${goal.progresso}%` }} />
                </div>
            </div>
            <div className="text-right flex-shrink-0">
                <p className="font-mono text-[12px] font-semibold text-gray-800">{fmtN(goal.current_amount)}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">/ {fmtN(goal.target_amount)}</p>
            </div>
        </div>
    );
}

// ── Expense transaction row ───────────────────────────────────────────────────
function ExpenseItem({ expense, isLast }) {
    const initial = (expense.description || '?').charAt(0).toUpperCase();
    const isNeeds = expense.bucket === 'necessidades';

    return (
        <div className={`flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors ${isLast ? '' : 'border-b border-black/5'}`}>
            <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-[13px] font-bold" style={{ background: isNeeds ? '#2563EB18' : '#D9770618', color: isNeeds ? '#1D4ED8' : '#B45309' }}>
                {initial}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[13.5px] font-medium text-gray-800 truncate">{expense.description}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: isNeeds ? '#2563EB10' : '#D9770610', color: isNeeds ? '#1D4ED8' : '#B45309' }}>
                        {isNeeds ? 'Necessidades' : 'Desejos'}
                    </span>
                    <span className="text-[11px] text-gray-500">{categoryLabel(expense.category)}</span>
                </div>
            </div>
            <span className="font-mono text-[13.5px] font-semibold text-red-600 flex-shrink-0">- {fmtN(expense.amount)}</span>
        </div>
    );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function Dashboard({ allocations, bucketStatus, goals, recentExpenses, insights, weeklyBudget, savingsTransfers, missingIncomes, currentMonth }) {
    const page = usePage();
    const user = page.props.auth?.user;
    const features = page.props.auth?.subscription?.features ?? {};
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [showIncomeModal, setShowIncomeModal] = useState(false);
    const [showGoalModal, setShowGoalModal] = useState(false);
    const [showSavingsModal, setShowSavingsModal] = useState(false);
    const [showLoanModal, setShowLoanModal] = useState(false);
    const [suggestedSaving, setSuggestedSaving] = useState('');
    const [fabOpen, setFabOpen] = useState(false);
    const { reduceMotion } = useMotionPreference();
    const staggerProps = getStaggerMotionProps(reduceMotion);
    const hasFeature = (featureKey) => {
        if (!featureKey) return true;
        if (user?.is_super_admin) return true;
        return features[featureKey] !== false;
    };
    const canIncomes = hasFeature('incomes');
    const canExpenses = hasFeature('expenses');
    const canGoals = hasFeature('goals');
    const canSavingsWallet = hasFeature('savings_wallet');
    const canLend = hasFeature('debts');
    const hasFabActions = canGoals || canIncomes || canExpenses || canLend;

    function openSavings(amount = '') {
        setSuggestedSaving(amount);
        setShowSavingsModal(true);
    }

    const headerQuickAction = canExpenses
        ? { label: '+ Nova Despesa', onClick: () => setShowExpenseModal(true) }
        : canIncomes
            ? { label: '+ Nova Renda', onClick: () => setShowIncomeModal(true) }
            : canGoals
                ? { label: '+ Nova Meta', onClick: () => setShowGoalModal(true) }
                : null;

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                        <h2 className="text-[17px] font-bold text-gray-900 tracking-tight">Painel Financeiro</h2>
                        <MonthSelector currentMonth={currentMonth} routeName="dashboard" className="mt-0.5" />
                    </div>
                    {headerQuickAction && (
                        <button onClick={headerQuickAction.onClick} className="btn-primary text-[13px] inline-flex items-center gap-1.5">
                            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                            {headerQuickAction.label.replace('+ ', '')}
                        </button>
                    )}
                </div>
            }
        >
            <Head title="Painel" />
            <FlashToast />

            {canExpenses && <QuickExpenseModal show={showExpenseModal} onClose={() => setShowExpenseModal(false)} />}
            {canIncomes && <QuickIncomeModal show={showIncomeModal} onClose={() => setShowIncomeModal(false)} />}
            {canGoals && <QuickGoalModal show={showGoalModal} onClose={() => setShowGoalModal(false)} />}
            {canLend && (
                <Modal show={showLoanModal} onClose={() => setShowLoanModal(false)} maxWidth="md">
                    <LoanForm balance={insights.is_current ? insights.wallet.balance : undefined} onClose={() => setShowLoanModal(false)} />
                </Modal>
            )}
            {canSavingsWallet && <SavingsTransferModal key={suggestedSaving} suggestedAmount={suggestedSaving} show={showSavingsModal} onClose={() => setShowSavingsModal(false)} />}

            <motion.div
                className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-8 py-5 pb-10 space-y-4"
                variants={staggerProps.variants}
                initial={staggerProps.initial}
                animate={staggerProps.animate}
            >

                <motion.div variants={staggerItem}>
                    <MonthVerdict insights={insights} bucketStatus={bucketStatus} />
                </motion.div>

                <motion.div variants={staggerItem}>
                    <WalletCard wallet={insights.wallet} month={currentMonth} missing={canIncomes ? missingIncomes : 0} />
                </motion.div>

                <motion.div variants={staggerItem}>
                    <ActionList
                        insights={insights}
                        month={currentMonth}
                        hasFeature={hasFeature}
                        onSave={openSavings}
                        onIncome={() => setShowIncomeModal(true)}
                    />
                </motion.div>

                <motion.div variants={staggerItem} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <CategoryBreakdown insights={insights} month={currentMonth} canOpen={canExpenses} />
                    <MonthTrend insights={insights} month={currentMonth} />
                </motion.div>

                <motion.div variants={staggerItem}>
                    <BucketPanel isCurrent={insights.is_current} allocations={allocations} bucketStatus={bucketStatus} />
                </motion.div>

                {(canSavingsWallet || insights.is_current) && (
                    <motion.div variants={staggerItem} className={`grid grid-cols-1 gap-4 items-start ${canSavingsWallet && insights.is_current ? 'lg:grid-cols-2' : ''}`}>
                        {canSavingsWallet && (
                            <SavingsCard
                                economia={bucketStatus.economia}
                                savingsTransfers={savingsTransfers}
                                onAddSaving={() => openSavings()}
                            />
                        )}
                        {insights.is_current && <WeeklyCard weeklyBudget={weeklyBudget} />}
                    </motion.div>
                )}

                <motion.div variants={staggerItem} className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

                    {canGoals && (
                        <motion.div whileHover={reduceMotion ? undefined : { y: -2 }} transition={{ duration: reduceMotion ? 0 : 0.2 }} className="bg-white rounded-xl border border-black/7 shadow-sm">
                            <div className="px-5 py-3.5 border-b border-black/6 flex items-center justify-between">
                                <span className="text-[13px] font-semibold text-gray-900">Metas</span>
                                <Link href={route('goals.index')} className="text-[12px] font-semibold text-brand-800 hover:underline">Ver todas</Link>
                            </div>
                            <div className="px-5 py-2">
                                {goals.length > 0
                                    ? goals.map(g => <GoalItem key={g.id} goal={g} />)
                                    : (
                                        <div className="text-center py-8">
                                            <p className="text-[13px] text-gray-500 mb-3">Nenhuma meta cadastrada</p>
                                            <Link href={route('goals.index')} className="btn-primary text-[12px] py-1.5 px-4">Criar meta</Link>
                                        </div>
                                    )
                                }
                            </div>
                        </motion.div>
                    )}

                    {canExpenses && (
                        <motion.div whileHover={reduceMotion ? undefined : { y: -2 }} transition={{ duration: reduceMotion ? 0 : 0.2 }} className="bg-white rounded-xl border border-black/7 shadow-sm">
                            <div className="px-5 py-3.5 border-b border-black/6 flex items-center justify-between">
                                <span className="text-[13px] font-semibold text-gray-900">Despesas Recentes</span>
                                <Link href={route('expenses.index')} className="text-[12px] font-semibold text-brand-800 hover:underline">Ver todas</Link>
                            </div>
                            {recentExpenses.length > 0
                                ? recentExpenses.slice(0, 6).map((e, i, list) => <ExpenseItem key={e.id} expense={e} isLast={i === list.length - 1} />)
                                : (
                                    <div className="text-center py-8 px-5">
                                        <p className="text-[13px] text-gray-500 mb-3">Nenhuma despesa registrada</p>
                                        <button onClick={() => setShowExpenseModal(true)} className="btn-primary text-[12px] py-1.5 px-4">Registrar despesa</button>
                                    </div>
                                )
                            }
                        </motion.div>
                    )}

                </motion.div>
            </motion.div>

            {/* FAB Speed Dial */}
            {hasFabActions && (
                <div className="fixed bottom-24 right-5 lg:bottom-8 lg:right-8 z-30 flex flex-col items-end gap-2">
                    <AnimatePresence>
                        {fabOpen && (
                            <motion.div
                                className="flex flex-col items-end gap-2"
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 8 }}
                                transition={{ duration: reduceMotion ? 0 : 0.2 }}
                            >
                                {canGoals && (
                                    <motion.button
                                        onClick={() => { setShowGoalModal(true); setFabOpen(false); }}
                                        className="flex items-center gap-2 bg-white border border-black/10 rounded-full px-3 py-2 shadow-md hover:bg-gray-50 transition-colors"
                                        whileHover={reduceMotion ? undefined : { x: -2 }}
                                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                                    >
                                        <span className="text-[12px] font-semibold text-gray-700">Nova Meta</span>
                                        <span className="w-7 h-7 rounded-full bg-[#00B679]/10 flex items-center justify-center text-brand-800">
                                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22" /></svg>
                                        </span>
                                    </motion.button>
                                )}

                                {canLend && (
                                    <motion.button
                                        onClick={() => { setShowLoanModal(true); setFabOpen(false); }}
                                        className="flex items-center gap-2 bg-white border border-black/10 rounded-full px-3 py-2 shadow-md hover:bg-gray-50 transition-colors"
                                        whileHover={reduceMotion ? undefined : { x: -2 }}
                                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                                    >
                                        <span className="text-[12px] font-semibold text-gray-700">Emprestar dinheiro</span>
                                        <span className="w-7 h-7 rounded-full bg-[#00B679]/10 flex items-center justify-center text-brand-800">
                                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" /></svg>
                                        </span>
                                    </motion.button>
                                )}

                                {canIncomes && (
                                    <motion.button
                                        onClick={() => { setShowIncomeModal(true); setFabOpen(false); }}
                                        className="flex items-center gap-2 bg-white border border-black/10 rounded-full px-3 py-2 shadow-md hover:bg-gray-50 transition-colors"
                                        whileHover={reduceMotion ? undefined : { x: -2 }}
                                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                                    >
                                        <span className="text-[12px] font-semibold text-gray-700">Nova Renda</span>
                                        <span className="w-7 h-7 rounded-full bg-[#00B679]/10 flex items-center justify-center text-brand-800">
                                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0" /></svg>
                                        </span>
                                    </motion.button>
                                )}

                                {canExpenses && (
                                    <motion.button
                                        onClick={() => { setShowExpenseModal(true); setFabOpen(false); }}
                                        className="flex items-center gap-2 bg-white border border-black/10 rounded-full px-3 py-2 shadow-md hover:bg-gray-50 transition-colors"
                                        whileHover={reduceMotion ? undefined : { x: -2 }}
                                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                                    >
                                        <span className="text-[12px] font-semibold text-gray-700">Nova Despesa</span>
                                        <span className="w-7 h-7 rounded-full bg-[#00B679]/10 flex items-center justify-center text-brand-800">
                                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5h18M7.5 15h1.5" /></svg>
                                        </span>
                                    </motion.button>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <motion.button
                        onClick={() => setFabOpen((v) => !v)}
                        title={fabOpen ? 'Fechar ações rápidas' : 'Ações rápidas'}
                        aria-label={fabOpen ? 'Fechar ações rápidas' : 'Ações rápidas'}
                        aria-expanded={fabOpen}
                        className="w-[52px] h-[52px] lg:w-14 lg:h-14 rounded-full bg-[#00B679] border-none cursor-pointer flex items-center justify-center shadow-lg shadow-[#00B679]/30 hover:scale-105 active:scale-95 transition-transform"
                        whileHover={reduceMotion ? undefined : { scale: 1.05 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.93 }}
                    >
                        <svg
                            width="22"
                            height="22"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2.5}
                            stroke="#fff"
                            className={`transition-transform duration-200 ${fabOpen ? 'rotate-45' : ''}`}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                    </motion.button>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
