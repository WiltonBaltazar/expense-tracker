import { Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { getPageMotionProps } from '@/lib/motion';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

const NAV_ITEMS = [
    { name: 'painel',   label: 'Painel',    href: 'dashboard',     match: 'dashboard', feature: 'dashboard'   },
    // Phones reach it from the dashboard: the bottom bar has no room for another tab
    { name: 'anual',    label: 'Visão anual', href: 'annual.index', match: 'annual.*', feature: 'dashboard', desktopOnly: true },
    { name: 'rendas',   label: 'Rendas',    href: 'incomes.index', match: 'incomes.*', feature: 'incomes'   },
    { name: 'despesas', label: 'Despesas',  href: 'expenses.index',match: 'expenses.*', feature: 'expenses'  },
    { name: 'dividas',  label: 'Dívidas',   href: 'debts.index',   match: 'debts.*', feature: 'debts'     },
    { name: 'metas',    label: 'Metas',     href: 'goals.index',   match: 'goals.*', feature: 'goals'     },
    { name: 'admin',    label: 'Admin',     href: 'admin.dashboard', match: 'admin.*'   },
    { name: 'ajustes',  label: 'Ajustes',   href: 'settings.edit', match: 'settings.*'  },
];

const NAV_ICONS = {
    painel: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
        </svg>
    ),
    anual: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
    ),
    rendas: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    despesas: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
        </svg>
    ),
    dividas: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 3.75h12A1.5 1.5 0 0119.5 5.25v15l-3-1.75-2.25 1.75L12 18.5l-2.25 1.75L7.5 18.5l-3 1.75v-15A1.5 1.5 0 016 3.75zM8.25 11.25h7.5M8.25 7.75h7.5" />
        </svg>
    ),
    metas: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
    ),
    ajustes: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    ),
    admin: (
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h3A2.25 2.25 0 0111.25 6v3A2.25 2.25 0 019 11.25H6A2.25 2.25 0 013.75 9V6zM12.75 6A2.25 2.25 0 0115 3.75h3A2.25 2.25 0 0120.25 6v3A2.25 2.25 0 0118 11.25h-3A2.25 2.25 0 0112.75 9V6zM3.75 15A2.25 2.25 0 016 12.75h3A2.25 2.25 0 0111.25 15v3A2.25 2.25 0 019 20.25H6A2.25 2.25 0 013.75 18v-3zM12.75 15A2.25 2.25 0 0115 12.75h3A2.25 2.25 0 0120.25 15v3A2.25 2.25 0 0118 20.25h-3A2.25 2.25 0 0112.75 18v-3z" />
        </svg>
    ),
};

const LogoIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
);

export default function AuthenticatedLayout({ header, children }) {
    const page = usePage();
    const user = page.props.auth.user;
    const features = page.props.auth?.subscription?.features ?? {};
    const { reduceMotion } = useMotionPreference();
    const initial = user.name.charAt(0).toUpperCase();
    const pageMotion = getPageMotionProps(reduceMotion);
    const hasFeature = (featureKey) => {
        if (!featureKey) return true;
        if (user?.is_super_admin) return true;
        return features[featureKey] !== false;
    };

    const navItems = NAV_ITEMS.filter((item) => {
        if (item.name === 'admin') {
            return Boolean(user?.is_super_admin);
        }

        return hasFeature(item.feature);
    });

    const isActiveRoute = (match) => {
        if (typeof route !== 'undefined') {
            try {
                return route().current(match);
            } catch (_) {
                // Fallback below
            }
        }

        const pathname = page?.url?.split('?')[0] || '';
        const base = match.replace('.*', '');

        if (match.includes('.*')) {
            return pathname.includes(base);
        }

        return pathname === `/${base}` || (base === 'dashboard' && pathname === '/dashboard');
    };

    return (
        <div style={{ minHeight: '100vh', background: '#F5F5F5' }}>

            {/* ── Desktop: left sidebar ── */}
            <aside className="hidden lg:flex" style={{
                position: 'fixed', top: 0, left: 0, bottom: 0, width: '232px', zIndex: 40,
                background: '#FFFFFF', borderRight: '1px solid rgba(0,0,0,0.07)',
                flexDirection: 'column', overflowY: 'auto',
            }}>
                {/* Logo */}
                <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                    <Link href={route('dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
                        <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: '#00B679', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <LogoIcon />
                        </div>
                        <span style={{ fontSize: '15px', fontWeight: 700, color: '#1A1A1A', letterSpacing: '-0.01em' }}>FinTrack</span>
                    </Link>
                </div>

                {/* Nav */}
                <nav style={{ flex: 1, padding: '10px 10px' }}>
                    {navItems.map((item) => {
                        const active = isActiveRoute(item.match);
                        return (
                            <Link
                                key={item.name}
                                href={route(item.href)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '11px',
                                    padding: '9px 12px', borderRadius: '8px', marginBottom: '1px',
                                    textDecoration: 'none', transition: 'all 0.12s',
                                    color: active ? '#00B679' : '#737373',
                                    background: active ? 'rgba(0,182,121,0.09)' : 'transparent',
                                    fontWeight: active ? 600 : 400, fontSize: '14px',
                                }}
                            >
                                <span style={{ color: active ? '#00B679' : '#9CA3AF', display: 'flex', flexShrink: 0 }}>
                                    {NAV_ICONS[item.name]}
                                </span>
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* User */}
                <div style={{ padding: '12px 10px', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px' }}>
                        <Link href={route('profile.edit')} style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0, textDecoration: 'none' }}>
                            <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(0,182,121,0.12)', border: '1px solid rgba(0,182,121,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <span style={{ fontSize: '12px', fontWeight: 700, color: '#00B679' }}>{initial}</span>
                            </div>
                            <p style={{ fontSize: '13px', fontWeight: 600, color: '#1A1A1A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</p>
                        </Link>
                        <Link
                            href={route('logout')} method="post" as="button"
                            title="Sair"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '8px', background: 'transparent', border: 'none', cursor: 'pointer', color: '#9CA3AF', flexShrink: 0, transition: 'background 0.12s, color 0.12s' }}
                            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.color = '#ef4444'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9CA3AF'; }}
                        >
                            <svg width="17" height="17" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                            </svg>
                        </Link>
                    </div>
                </div>
            </aside>

            {/* ── Mobile top bar ── */}
            <div className="lg:hidden" style={{ position: 'sticky', top: 0, zIndex: 50, background: '#FFFFFF', borderBottom: '1px solid rgba(0,0,0,0.07)' }}>
                <div style={{ height: '54px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px' }}>
                    <Link href={route('dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
                        <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: '#00B679', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <LogoIcon />
                        </div>
                        <span style={{ fontSize: '15px', fontWeight: 700, color: '#1A1A1A' }}>FinTrack</span>
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Link href={route('profile.edit')} style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(0,182,121,0.1)', border: '1px solid rgba(0,182,121,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#00B679' }}>{initial}</span>
                        </Link>
                        <Link href={route('logout')} method="post" as="button"
                            title="Sair"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', cursor: 'pointer', color: '#ef4444', textDecoration: 'none', flexShrink: 0 }}>
                            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                            </svg>
                        </Link>
                    </div>
                </div>
            </div>

            {/* ── Main content (offset for sidebar on desktop) ── */}
            <div className="lg:ml-[232px] pb-20 lg:pb-0">
                {header && (
                    <header style={{ background: '#FFFFFF', borderBottom: '1px solid rgba(0,0,0,0.07)' }}>
                        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '14px 24px' }} className="lg:px-8 lg:py-4">
                            {header}
                        </div>
                    </header>
                )}
                <motion.main
                    key={page?.url || 'page'}
                    initial={pageMotion.initial}
                    animate={pageMotion.animate}
                    transition={pageMotion.transition}
                >
                    {children}
                </motion.main>
            </div>

            {/* ── Mobile bottom nav ── */}
            <nav className="lg:hidden pb-safe" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50, background: '#FFFFFF', borderTop: '1px solid rgba(0,0,0,0.07)' }}>
                <div style={{ height: '62px', display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '0 4px' }}>
                    {navItems.filter((item) => !item.desktopOnly).map((item) => {
                        const active = isActiveRoute(item.match);
                        return (
                            <Link
                                key={item.name}
                                href={route(item.href)}
                                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', flex: 1, textDecoration: 'none', color: active ? '#00B679' : '#9CA3AF', transition: 'color 0.12s', minHeight: '44px' }}
                            >
                                {NAV_ICONS[item.name]}
                                <span style={{ fontSize: '9.5px', fontWeight: 600, letterSpacing: '0.02em' }}>{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
