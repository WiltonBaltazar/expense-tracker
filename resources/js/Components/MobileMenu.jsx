import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700';
const row = `w-full flex items-center gap-3.5 min-h-[48px] px-3 rounded-lg text-[16px] text-left transition-colors ${focus}`;
const iconButton = `w-11 h-11 flex items-center justify-center rounded-lg text-gray-800 hover:bg-gray-100 active:bg-gray-200 transition-colors ${focus}`;

const Icon = ({ d, size = 20 }) => (
    <svg aria-hidden="true" width={size} height={size} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
);

/** Every section on a phone, with the account on top and the way out at the bottom. */
export default function MobileMenu({ user, items, icons, isActive }) {
    const [open, setOpen] = useState(false);
    const { reduceMotion } = useMotionPreference();
    const close = () => setOpen(false);
    const profile = isActive('profile.*');

    // The sidebar takes over on wide screens; an open drawer would leave the page locked behind it
    useEffect(() => {
        const wide = window.matchMedia('(min-width: 1024px)');
        const onChange = () => wide.matches && setOpen(false);
        wide.addEventListener('change', onChange);
        return () => wide.removeEventListener('change', onChange);
    }, []);

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menu" aria-haspopup="dialog" aria-expanded={open} className={`${iconButton} -mr-2.5`}>
                <Icon size={24} d="M4 7h16M4 12h16M4 17h16" />
            </button>

            <Dialog open={open} onClose={close} className="relative z-[60] lg:hidden">
                <DialogBackdrop transition className={`fixed inset-0 bg-black/40 transition-opacity data-[closed]:opacity-0 ${reduceMotion ? 'duration-0' : 'duration-200 ease-out'}`} />
                <DialogPanel transition
                    className={`fixed inset-y-0 right-0 w-[min(320px,86vw)] flex flex-col bg-white shadow-[-8px_0_32px_rgba(0,0,0,0.14)] pt-[env(safe-area-inset-top)] transition-transform data-[closed]:translate-x-full
                        ${reduceMotion ? 'duration-0' : 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[leave]:duration-200'}`}>
                    <DialogTitle className="sr-only">Menu</DialogTitle>

                    <div className="flex items-center gap-2 p-3 border-b border-gray-200">
                        <Link href={route('profile.edit')} onClick={close} aria-current={profile ? 'page' : undefined} className={`flex-1 min-w-0 flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 ${focus}`}>
                            <span aria-hidden="true" className="w-10 h-10 flex-none rounded-full bg-brand-100 text-brand-800 flex items-center justify-center text-[16px] font-bold">{user.name.charAt(0).toUpperCase()}</span>
                            <span className="min-w-0">
                                <span className="block text-[15px] font-semibold text-gray-900 truncate">{user.name}</span>
                                <span className="block text-[13px] text-gray-600">Ver perfil</span>
                            </span>
                        </Link>
                        <button type="button" onClick={close} aria-label="Fechar menu" className={`${iconButton} flex-none`}>
                            <Icon size={22} d="M6 18L18 6M6 6l12 12" />
                        </button>
                    </div>

                    <nav aria-label="Menu principal" className="flex-1 overflow-y-auto overscroll-contain p-3">
                        <ul className="space-y-0.5">
                            {items.map((item) => {
                                const active = isActive(item.match);
                                return (
                                    <li key={item.name}>
                                        <Link href={route(item.href)} onClick={close} aria-current={active ? 'page' : undefined}
                                            className={`${row} ${active ? 'bg-brand-50 text-brand-800 font-semibold' : 'text-gray-800 font-medium hover:bg-gray-50 active:bg-gray-100'}`}>
                                            <span aria-hidden="true" className={active ? '' : 'text-gray-500'}>{icons[item.name]}</span>
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="border-t border-gray-200 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
                        <Link href={route('logout')} method="post" as="button" className={`${row} font-medium text-red-700 hover:bg-red-50 active:bg-red-100`}>
                            <Icon d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M18.75 15l3-3m0 0l-3-3m3 3H9" />
                            Sair
                        </Link>
                    </div>
                </DialogPanel>
            </Dialog>
        </>
    );
}
