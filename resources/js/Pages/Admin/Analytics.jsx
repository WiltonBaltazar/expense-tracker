import MetricCard from '@/Components/Admin/MetricCard';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { fmtDateTime } from '@/lib/date';
import {
    Area,
    AreaChart,
    CartesianGrid,
    Pie,
    PieChart,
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

export default function Analytics({
    adminDomain,
    generatedAt,
    stats,
    series,
    activitySeries,
    featureAdoption,
    goalCompletion,
}) {
    const { reduceMotion } = useMotionPreference();
    const stagger = getStaggerMotionProps(reduceMotion);

    return (
        <AdminLayout
            title="Utilização"
            subtitle="O que os utilizadores registam e com que frequência"
            adminDomain={adminDomain}
        >
            <Head title="Utilização" />

            <motion.div {...stagger} className="space-y-5">
                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Movimentos por utilizador"
                        value={Number(stats.avg_events_per_active_user_30d || 0).toFixed(1)}
                        helper="Média por utilizador ativo, 30 dias"
                    />

                    <MetricCard
                        title="Poupança depositada"
                        value={`${currency(stats.savings_total_deposited)} MT`}
                        helper="Total desde o início, de todos os utilizadores"
                    />

                    <MetricCard
                        title="Transferido para metas"
                        value={`${currency(stats.transfer_to_goals_month)} MT`}
                        helper="Este mês"
                    />

                    <MetricCard
                        title="Metas concluídas"
                        value={`${Number(stats.goal_completion_rate || 0).toFixed(1)}%`}
                        helper="De todas as metas criadas"
                    />
                </motion.section>

                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm xl:col-span-2">
                        <p className="text-sm font-semibold text-slate-900">Rendimentos e despesas dos utilizadores (6 meses)</p>
                        <p className="mb-4 text-xs text-slate-500">Soma do que registaram em cada mês</p>

                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={series} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                                    <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={60} />
                                    <Tooltip formatter={(value, key) => key === 'new_users' ? number(value) : `${currency(value)} MT`} contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0' }} />
                                    <Area type="monotone" dataKey="income" name="Rendimentos" stroke="#009D69" fill="#009D69" fillOpacity={0.08} strokeWidth={2.3} />
                                    <Area type="monotone" dataKey="expense" name="Despesas" stroke="#6B7280" fill="#6B7280" fillOpacity={0.08} strokeWidth={2.3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm">
                        <p className="text-sm font-semibold text-slate-900">Metas dos utilizadores</p>
                        <p className="text-xs text-slate-500">Concluídas e ativas</p>

                        <div className="mt-4 flex h-[220px] items-center justify-center">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={goalCompletion}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={55}
                                        outerRadius={88}
                                        paddingAngle={4}
                                        fill="#009D69"
                                    />
                                    <Tooltip formatter={(value) => number(value)} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Concluídas</span>
                                <span className="font-semibold text-slate-900">{number(goalCompletion?.[0]?.value || 0)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Ativas</span>
                                <span className="font-semibold text-slate-900">{number(goalCompletion?.[1]?.value || 0)}</span>
                            </div>
                        </div>
                    </div>
                </motion.section>

                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm xl:col-span-2">
                        <p className="text-sm font-semibold text-slate-900">Registos por dia (14 dias)</p>
                        <p className="mb-4 text-xs text-slate-500">Quantos rendimentos e despesas foram registados</p>

                        <div className="h-[270px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={activitySeries} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={45} />
                                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0' }} />
                                    <Area type="monotone" dataKey="incomes" name="Rendimentos" stroke="#009D69" fill="#009D69" fillOpacity={0.08} strokeWidth={2} />
                                    <Area type="monotone" dataKey="expenses" name="Despesas" stroke="#6B7280" fill="#6B7280" fillOpacity={0.08} strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm">
                        <p className="text-sm font-semibold text-slate-900">Funcionalidades usadas</p>
                        <p className="mb-4 text-xs text-slate-500">Parte dos utilizadores que usa cada uma</p>

                        <div className="space-y-3">
                            {featureAdoption.map((item) => (
                                <div key={item.label}>
                                    <div className="mb-1 flex items-center justify-between text-xs">
                                        <span className="text-slate-600">{item.label}</span>
                                        <span className="font-semibold text-slate-800">{number(item.count)} ({Number(item.percentage).toFixed(1)}%)</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-slate-200">
                                        <div className="h-2 rounded-full bg-brand-600" style={{ width: `${Math.min(100, Math.max(0, Number(item.percentage)))}%` }} />
                                    </div>
                                </div>
                            ))}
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
