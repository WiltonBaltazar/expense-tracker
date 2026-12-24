import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/** Confirms the last server action (session flash) without interrupting. */
export default function FlashToast() {
    const { flash } = usePage().props;
    const [visible, setVisible] = useState(false);
    const message = flash?.error || flash?.success;

    useEffect(() => {
        if (!message) return undefined;
        setVisible(true);
        const timer = setTimeout(() => setVisible(false), 5000);
        return () => clearTimeout(timer);
    }, [flash]);

    return (
        <div role="status" className="fixed inset-x-0 bottom-24 lg:bottom-8 z-40 flex justify-center px-20 pointer-events-none">
            {visible && message && (
                <p className={`rounded-lg px-4 py-3 text-[13.5px] font-semibold text-white shadow-lg ${flash.error ? 'bg-red-600' : 'bg-gray-900'}`}>{message}</p>
            )}
        </div>
    );
}
