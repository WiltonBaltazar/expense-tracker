import MetricCard from '@/Components/Admin/MetricCard';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { fmtDateTime } from '@/lib/date';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getStaggerMotionProps, staggerItem } from '@/lib/motion';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

const currency = (value) => Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const number = (value) => Number(value || 0).toLocaleString('pt-BR');

export default function Subscriptions({
    adminDomain,
    generatedAt,
    stats,
    plans,
    series,
    subscriptions,
}) {
    const { reduceMotion } = useMotionPreference();
    const stagger = getStaggerMotionProps(reduceMotion);

    return (
        <AdminLayout
            title="Subscrições"
            subtitle="Quem subscreve cada plano"
            adminDomain={adminDomain}
        >
            <Head title="Subscrições" />

            <motion.div {...stagger} className="space-y-5">
                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Subscritores Totais"
                        value={number(stats.total_subscribers)}
                        helper={`${number(stats.active_subscribers)} ativos`}
                    />
                    <MetricCard
                        title="Plano Gratuito"
                        value={number(stats.free_subscribers)}
                        helper={`${number(stats.paid_subscribers)} pagos (${Number(stats.paid_ratio || 0).toFixed(1)}%)`}
                    />
                    <MetricCard
                        title="Novas no Mês"
                        value={number(stats.new_subscribers_month)}
                        helper={`${number(stats.canceled_subscribers_month)} canceladas`}
                    />
                    <MetricCard
                        title="Receita mensal"
                        value={`${currency(stats.mrr)} MT`}
                        helper="Estimativa das subscrições ativas"
                    />
                </motion.section>

                <motion.section variants={staggerItem} className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm xl:col-span-2">
                        <p className="text-sm font-semibold text-slate-900">Novas e canceladas (6 meses)</p>
                        <p className="mb-4 text-xs text-slate-500">Subscrições por mês</p>

                        <div className="h-[290px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={series} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                                    <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={45} />
                                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0' }} />
                                    <Area type="monotone" dataKey="new_subscriptions" name="Novas" stroke="#009D69" fill="#009D69" fillOpacity={0.08} strokeWidth={2.3} />
                                    <Area type="monotone" dataKey="canceled_subscriptions" name="Canceladas" stroke="#DC2626" fill="#DC2626" fillOpacity={0.08} strokeWidth={2.3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm">
                        <p className="text-sm font-semibold text-slate-900">Planos</p>
                        <p className="mb-4 text-xs text-slate-500">Preço e subscritores ativos</p>

                        <div className="space-y-3">
                            {plans.map((plan) => (
                                <div key={plan.id} className="rounded-xl border border-slate-100 p-3">
                                    <div className="mb-1 flex items-center justify-between">
                                        <p className="text-sm font-semibold text-slate-900">{plan.name}</p>
                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                            {plan.code}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        {plan.is_free ? 'Grátis' : `${currency(plan.price_monthly)} ${plan.currency}/mês`} • {number(plan.active_subscribers_count)} ativos
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">{number(plan.features_count)} funcionalidades</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.section>

                <motion.section variants={staggerItem} className="rounded-xl border border-black/7 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-900">Subscritores</p>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            {number(subscriptions.length)} registos
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                                    <th className="py-2">Utilizador</th>
                                    <th className="py-2">Plano</th>
                                    <th className="py-2">Preço</th>
                                    <th className="py-2">Estado</th>
                                    <th className="py-2">Início</th>
                                    <th className="py-2">Cancelamento</th>
                                </tr>
                            </thead>
                            <tbody>
                                {subscriptions.map((subscription) => (
                                    <tr key={subscription.id} className="border-b border-slate-100">
                                        <td className="py-2.5">
                                            <p className="font-medium text-slate-800">{subscription.user.name}</p>
                                            <p className="text-xs text-slate-500">{subscription.user.email}</p>
                                        </td>
                                        <td className="py-2.5 text-slate-600">{subscription.plan.name}</td>
                                        <td className="py-2.5 text-slate-600">
                                            {subscription.plan.is_free
                                                ? 'Grátis'
                                                : `${currency(subscription.plan.price_monthly)} ${subscription.plan.currency}`}
                                        </td>
                                        <td className="py-2.5">
                                            <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                                                {subscription.status}
                                            </span>
                                        </td>
                                        <td className="py-2.5 text-slate-500">{subscription.started_at || '-'}</td>
                                        <td className="py-2.5 text-slate-500">{subscription.canceled_at || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.section>

                <motion.section variants={staggerItem}>
                    <p className="text-xs text-slate-500">Atualizado em {fmtDateTime(generatedAt)}</p>
                </motion.section>
            </motion.div>
        </AdminLayout>
    );
}
