import MetricCard from '@/Components/Admin/MetricCard';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { fmtDateTime } from '@/lib/date';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { getStaggerMotionProps, staggerItem } from '@/lib/motion';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

const currency = (value) => Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const number = (value) => Number(value || 0).toLocaleString('pt-BR');

function ChangePill({ value }) {
    return (
        <span className="font-semibold tabular-nums text-slate-900">
            {Number(value) >= 0 ? '+' : ''}
            {Number(value || 0).toFixed(1)}%
        </span>
    );
}

export default function Dashboard({
    adminDomain,
    generatedAt,
    stats,
    series,
}) {
    const { reduceMotion } = useMotionPreference();
    const stagger = getStaggerMotionProps(reduceMotion);

    return (
        <AdminLayout
            title="Visão geral"
            subtitle="Quem usa o FinTrack e o que registou este mês"
            adminDomain={adminDomain}
        >
            <Head title="Visão geral" />

            <motion.div {...stagger} className="space-y-5">
                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Utilizadores"
                        value={number(stats.total_users)}
                        helper={`${number(stats.new_users_month)} novos este mês`}
                    />

                    <MetricCard
                        title="Ativos (30 dias)"
                        value={number(stats.active_users_30d)}
                        helper={`${Number(stats.engagement_ratio_30d || 0).toFixed(1)}% da base`}
                    />

                    <MetricCard
                        title="Rendimentos registados (mês)"
                        value={`${currency(stats.monthly_income)} MT`}
                        helper="O que os utilizadores registaram, não é receita do FinTrack"
                    />

                    <MetricCard
                        title="Despesas registadas (mês)"
                        value={`${currency(stats.monthly_expense)} MT`}
                        helper="O que os utilizadores registaram"
                    />
                </motion.section>

                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm xl:col-span-2">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold text-slate-900">Rendimentos e despesas dos utilizadores</p>
                                <p className="text-xs text-slate-500">Últimos 6 meses</p>
                            </div>

                            <div className="flex gap-2">
                                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                                    Rendimentos <ChangePill value={stats.monthly_income_change} />
                                </div>
                                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                                    Despesas <ChangePill value={stats.monthly_expense_change} />
                                </div>
                            </div>
                        </div>

                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={series} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                                    <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={60} />
                                    <Tooltip formatter={(value) => `${currency(value)} MT`} contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0' }} />
                                    <Area type="monotone" dataKey="income" name="Rendimentos" stroke="#009D69" fill="#009D69" fillOpacity={0.08} strokeWidth={2.5} />
                                    <Area type="monotone" dataKey="expense" name="Despesas" stroke="#6B7280" fill="#6B7280" fillOpacity={0.08} strokeWidth={2.5} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm">
                            <p className="text-sm font-semibold text-slate-900">Poupança e metas (mês)</p>
                            <div className="mt-3 space-y-2 text-sm text-slate-600">
                                <p>Poupança → Metas: <span className="font-semibold text-slate-900">{currency(stats.transfer_to_goals_month)} MT</span></p>
                                <p>Metas → Poupança: <span className="font-semibold text-slate-900">{currency(stats.transfer_to_savings_month)} MT</span></p>
                                <p>Saldo líquido: <span className="font-semibold text-brand-800">{currency(stats.net_goal_funding_month)} MT</span></p>
                            </div>
                        </div>

                        {/* The sidebar is hidden on phones, so this is the menu there */}
                        <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm lg:hidden">
                            <p className="text-sm font-semibold text-slate-900">Outras páginas</p>
                            <div className="mt-3 grid grid-cols-1 gap-2">
                                <Link href={route('admin.analytics')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-800">
                                    Utilização
                                </Link>
                                <Link href={route('admin.customers.index')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-800">
                                    Utilizadores
                                </Link>
                                <Link href={route('admin.subscriptions.index')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-800">
                                    Subscrições
                                </Link>
                                <Link href={route('admin.plans.index')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-800">
                                    Planos
                                </Link>
                                <Link href={route('admin.users.index')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-800">
                                    Administradores
                                </Link>
                            </div>
                        </div>
                    </div>
                </motion.section>

                <motion.section variants={staggerItem}>
                    <p className="text-xs text-slate-500">Atualizado em {fmtDateTime(generatedAt)}</p>
                </motion.section>
            </motion.div>
        </AdminLayout>
    );
}
