import CategoryBreakdown from '@/Components/Dashboard/CategoryBreakdown';
import MonthVerdict from '@/Components/Dashboard/MonthVerdict';
import DebtDemo from '@/Components/Landing/DebtDemo';
import IncomeSplit, { IncomeField } from '@/Components/Landing/IncomeSplit';
import SpreadDemo from '@/Components/Landing/SpreadDemo';
import { focus, gutter, heading, lead, primary } from '@/Components/Landing/styles';
import { fmtShort } from '@/lib/money';
import { DEFAULT_SPLIT, readSplitDraft, saveSplitDraft } from '@/lib/splitDraft';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

const LogoIcon = () => (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
);

const featureLabels = {
    dashboard:      'Quanto pode gastar por dia',
    incomes:        'Um pagamento dividido por vários meses',
    expenses:       'Contas fixas que se repetem sozinhas',
    goals:          'Metas com valor e prazo',
    savings_wallet: 'Poupança à parte do que gasta',
    debts:          'O mês em que acaba de pagar cada dívida',
};

const details = [
    ['Contas que se repetem', 'Registe a internet, as propinas ou a renda de casa uma vez. Contam de novo com a frequência que escolher.'],
    ['Limites por categoria', 'Defina um máximo por mês para o que costuma fugir do controle e veja quanto falta para lá chegar.'],
    ['M-Pesa, e-Mola e mKesh', 'Marque cada movimento com a forma de pagamento: carteira móvel, banco ou dinheiro.'],
    ['Metas e poupança', 'Transfira o que guardou para um objetivo e acompanhe quanto falta para o completar.'],
    ['O ano numa só vista', 'Rendimento, gastos e poupança de janeiro a dezembro, com os gastos agrupados por tipo.'],
    ['Ficheiro Excel', 'Descarregue um ano ou todos os seus registos e continue a trabalhar na folha de cálculo.'],
];

// Example month for the dashboard panels below. The parts add up: 19.500 spent of a 28.000 plan.
const exampleBuckets = { necessidades: { alocado: 17500, gasto: 14200 }, desejos: { alocado: 10500, gasto: 5300 }, economia: { alocado: 7000, transferido: 7000 } };
const exampleAllocations = { necessidades: { percentual: 50 }, desejos: { percentual: 30 }, economia: { percentual: 20 } };
const exampleInsights = {
    verdict: { tone: 'good', title: 'Outubro está dentro do plano', detail: 'Gastou 19.500 MT dos 28.000 MT que tinha para gastar.' },
    base_income: 35000, income: 35000, per_day: 850, days_left: 10, is_current: true,
    comparison_label: 'setembro até dia 22',
    categories: [
        { category: 'Aluguel', label: 'Renda de casa', amount: 9000, pct: 46, previous: 9000, change: 0 },
        { category: 'Mercado', label: 'Mercado', amount: 3900, pct: 20, previous: 4500, change: -600 },
        { category: 'Restaurantes', label: 'Restaurantes', amount: 2800, pct: 14, previous: 1900, change: 900 },
        { category: 'Lazer', label: 'Lazer', amount: 2500, pct: 13, previous: 2500, change: 0 },
        { category: 'Transporte', label: 'Transporte', amount: 1300, pct: 7, previous: 1500, change: -200 },
    ],
};

// Registration always falls back to the free plan, so it is the only one safe to show without data
const fallbackPlans = [
    { code: 'gratis', name: 'Gratuito', description: 'Para quem está a começar a organizar o dinheiro.', price_monthly: 0, duration_months: 1, is_free: true, features: ['dashboard', 'incomes', 'expenses', 'debts'] },
];

/** Plans store features either as a list of keys or as { key: enabled }. */
function planFeatures({ features }) {
    const keys = Array.isArray(features) ? features : Object.keys(features ?? {}).filter((k) => features[k]);
    return keys.length > 0 ? keys : Object.keys(featureLabels);
}

function PlanRow({ plan, signedIn }) {
    const every = plan.duration_months > 1 ? `a cada ${plan.duration_months} meses` : 'por mês';

    return (
        <li className="grid gap-x-10 gap-y-5 py-8 border-t border-gray-300 last:border-b md:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_auto] md:items-start">
            <div>
                <h3 className="text-[22px] font-bold tracking-[-0.02em] text-gray-900">{plan.name}</h3>
                {plan.description && <p className="text-[16px] leading-relaxed text-gray-600 mt-1 max-w-[40ch]">{plan.description}</p>}
            </div>
            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[16px] text-gray-800">
                {planFeatures(plan).map((key) => (
                    <li key={key} className="flex gap-2.5">
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="flex-none mt-[3px] text-brand-800"><path d="M5 13l4 4L19 7" /></svg>
                        {featureLabels[key] ?? key}
                    </li>
                ))}
            </ul>
            <div className="flex items-center justify-between gap-6 md:flex-col md:items-end md:gap-4 md:min-w-[190px]">
                <p className="md:text-right">
                    <span className="block text-[26px] leading-tight font-bold tracking-[-0.025em] tabular-nums text-gray-900">{fmtShort(plan.is_free ? 0 : plan.price_monthly)}</span>
                    <span className="text-[15px] text-gray-600">{every}</span>
                </p>
                {!signedIn && <Link href={route('register', { plan: plan.code })} className={primary}>{plan.is_free ? 'Criar conta' : `Subscrever ${plan.name}`}</Link>}
            </div>
        </li>
    );
}

export default function Welcome({ auth, plans }) {
    const [income, setIncome] = useState(() => readSplitDraft()?.income ?? 20000);
    const [split, setSplit] = useState(() => readSplitDraft()?.split ?? DEFAULT_SPLIT);
    // Saved only once the visitor changes something, so sign-up never shows an example as their choice
    const change = (next) => {
        const draft = { income, split, ...next };
        setIncome(draft.income);
        setSplit(draft.split);
        if (!auth.user) saveSplitDraft(draft);
    };
    const displayPlans = plans && plans.length > 0 ? plans : fallbackPlans;
    const createLabel = displayPlans.some((p) => p.is_free) ? 'Criar conta grátis' : 'Criar conta';
    const start = auth.user ? { href: route('dashboard'), label: 'Abrir o painel' } : { href: route('register'), label: createLabel };
    const textLink = `inline-flex items-center min-h-[44px] px-2 sm:px-3 rounded text-[15px] font-medium text-gray-700 hover:text-gray-950 hover:underline underline-offset-4 whitespace-nowrap ${focus}`;

    return (
        <>
            <Head title="FinTrack: orçamento pessoal em Meticais">
                <meta name="description" content="Divida cada rendimento em necessidades, desejos e poupança, saiba quanto pode gastar por dia e quando acaba de pagar as suas dívidas. Orçamento pessoal em Meticais." />
            </Head>

            <div className="min-h-screen bg-white font-sans text-gray-900 antialiased selection:bg-brand-200 selection:text-brand-950">
                <header className={`${gutter} h-[72px] flex items-center justify-between gap-4`}>
                    <a href="/" className={`flex items-center gap-2.5 rounded ${focus}`}>
                        <span className="w-8 h-8 rounded-lg bg-brand-800 flex items-center justify-center"><LogoIcon /></span>
                        <span className="text-[19px] font-bold tracking-[-0.02em]">FinTrack</span>
                    </a>
                    <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-3 -mr-2 sm:-mr-3">
                        <a href="#como-funciona" className={`${textLink} !hidden md:!inline-flex`}>Como funciona</a>
                        <a href="#planos" className={textLink}>Planos</a>
                        {auth.user
                            ? <Link href={route('dashboard')} className={textLink}>Painel</Link>
                            : <Link href={route('login')} className={textLink}>Entrar</Link>}
                    </nav>
                </header>

                <main>
                    <section id="inicio">
                        <div className={`${gutter} pt-6 sm:pt-10 pb-9 grid grid-cols-1 gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end`}>
                            <div>
                                <h1 className="text-[2.5rem] sm:text-[3.5rem] xl:text-[4rem] leading-[1.03] font-bold tracking-[-0.032em] text-balance">Cada rendimento, dividido antes de ser gasto</h1>
                                <p className={`${lead} mt-4 max-w-[56ch]`}>Escreva quanto recebe e arraste as divisões. O FinTrack acompanha cada parte ao longo do mês e mostra quando sai do plano.</p>
                                <a href="#varios-meses" className={`inline-flex items-center min-h-[44px] mt-1 text-[16px] font-semibold text-brand-800 underline underline-offset-4 decoration-brand-300 hover:decoration-brand-800 rounded ${focus}`}>Não recebe todos os meses? Divida um pagamento por vários</a>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-1 gap-3 sm:items-end">
                                <IncomeField value={income} onChange={(value) => change({ income: value })} />
                                <Link id="criar-conta" href={start.href} className={`${primary} !min-h-[56px]`}>{auth.user ? start.label : `${createLabel} com esta divisão`}</Link>
                                {!auth.user && <p className="text-[14px] text-gray-600 sm:col-span-2 lg:col-span-1">Não pedimos cartão. Pode mudar a divisão quando quiser.</p>}
                            </div>
                        </div>
                        <IncomeSplit income={income} split={split} onSplit={(value) => change({ split: value })} />
                    </section>

                    <section id="como-funciona" className={`${gutter} py-20 sm:py-32 scroll-mt-4`}>
                        <h2 className={`${heading} max-w-[18ch]`}>Abra o painel e saiba como vai o mês</h2>
                        <p className={`${lead} mt-4 max-w-[60ch]`}>Primeiro a resposta, depois os números. O painel diz se está dentro do plano e quanto ainda pode gastar por dia sem mexer na poupança.</p>
                        <p className="text-[15px] text-gray-600 mt-3">Os valores dos painéis abaixo são um exemplo.</p>
                        <div className="mt-10 sm:mt-14"><MonthVerdict insights={exampleInsights} bucketStatus={exampleBuckets} allocations={exampleAllocations} /></div>
                        <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center">
                            <CategoryBreakdown insights={exampleInsights} canOpen={false} />
                            <div>
                                <h3 className="text-[1.625rem] leading-tight font-bold tracking-[-0.025em] text-balance">Veja o que mudou desde o mês passado</h3>
                                <p className={`${lead} mt-3 max-w-[48ch]`}>Cada categoria é comparada com os mesmos dias do mês anterior. Se algo pesa mais no bolso, o painel mostra por onde começar a cortar.</p>
                            </div>
                        </div>
                    </section>

                    <section id="varios-meses" className={`${gutter} bg-brand-50 py-20 sm:py-28`}>
                        <h2 className={`${heading} max-w-[20ch]`}>Um pagamento pode cobrir vários meses</h2>
                        <p className={`${lead} mt-4 max-w-[60ch] !text-gray-700`}>Para quem recebe por projeto, por época ou de várias fontes. Escolha quantos meses o dinheiro tem de durar e veja se chega para as contas.</p>
                        <SpreadDemo />
                    </section>

                    <section id="dividas" className={`${gutter} pt-20 sm:pt-32 grid gap-x-16 gap-y-10 lg:grid-cols-2 lg:items-start`}>
                        <div>
                            <h2 className={`${heading} max-w-[16ch]`}>Saiba quando acaba de pagar o que deve</h2>
                            <p className={`${lead} mt-4 max-w-[48ch]`}>Registe a dívida e diga quanto pode pagar por mês. O FinTrack mostra o mês em que acaba, e quanto precisa de pagar se quiser acabar antes.</p>
                            <p className={`${lead} mt-4 max-w-[48ch]`}>Num mês pode pagar mais, noutro menos. Cada pagamento baixa a dívida e sai do rendimento que escolher, por isso o painel mostra sempre o que sobra de verdade.</p>
                        </div>
                        <DebtDemo />
                    </section>

                    <section className={`${gutter} py-20 sm:py-32 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]`}>
                        <h2 className={heading}>Feito para as contas do dia a dia</h2>
                        <dl className="grid sm:grid-cols-2 gap-x-12 gap-y-10">
                            {details.map(([title, text]) => (
                                <div key={title}>
                                    <dt className="text-[19px] font-bold tracking-[-0.015em]">{title}</dt>
                                    <dd className="text-[16px] leading-relaxed text-gray-600 mt-1.5 max-w-[42ch] text-pretty">{text}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section id="planos" className={`${gutter} pb-20 sm:pb-32 scroll-mt-10`}>
                        <h2 className={heading}>Planos</h2>
                        <p className={`${lead} mt-3 mb-10`}>Preços em Meticais.</p>
                        <ul>{displayPlans.map((plan) => <PlanRow key={plan.code} plan={plan} signedIn={Boolean(auth.user)} />)}</ul>
                    </section>
                </main>

                {/* Closes on the same 50/30/20 fields the page opened with */}
                <footer className="grid lg:grid-cols-[50fr_30fr_20fr]">
                    <div className="bg-brand-800 text-white py-14 lg:py-20 px-5 sm:px-8 lg:pl-[max(1.25rem,calc((100vw-80rem)/2))] lg:pr-10">
                        <h2 className="text-[2rem] sm:text-[2.75rem] leading-[1.08] font-bold tracking-[-0.03em] text-balance">Comece pelo rendimento deste mês</h2>
                        <Link href={start.href} className="mt-8 inline-flex items-center justify-center min-h-[52px] px-6 rounded-lg bg-white text-brand-900 text-[16px] font-semibold hover:bg-brand-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{start.label}</Link>
                    </div>
                    <nav aria-label="Rodapé" className="bg-brand-300 text-brand-950 px-5 sm:px-8 lg:px-7 py-8 lg:py-20 flex flex-wrap gap-x-7 lg:flex-col lg:gap-1">
                        {[['#como-funciona', 'Como funciona'], ['#dividas', 'Dívidas'], ['#planos', 'Planos']].map(([href, label]) => (
                            <a key={href} href={href} className={`inline-flex items-center min-h-[44px] text-[17px] font-semibold hover:underline underline-offset-4 rounded ${focus}`}>{label}</a>
                        ))}
                        {!auth.user && <Link href={route('login')} className={`inline-flex items-center min-h-[44px] text-[17px] font-semibold hover:underline underline-offset-4 rounded ${focus}`}>Entrar</Link>}
                    </nav>
                    <div className="bg-brand-100 text-brand-950 px-5 sm:px-8 lg:px-7 py-8 lg:py-20 flex lg:flex-col justify-between gap-4 text-[15px]">
                        <p className="text-[19px] font-bold tracking-[-0.02em]">FinTrack</p>
                        <p>© {new Date().getFullYear()} FinTrack</p>
                    </div>
                </footer>
            </div>
        </>
    );
}
