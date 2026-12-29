import { usePage } from '@inertiajs/react';
import { PART_KEYS, PARTS } from '@/lib/parts';

/** An empty screen that shows which part of the income will fill it, at the user's own percentages. */
export default function EmptySplit({ active = PART_KEYS, title, children, action }) {
    const split = usePage().props.auth.split ?? [50, 30, 20];

    return (
        <section className="bg-white rounded-xl border border-black/7 shadow-sm overflow-hidden">
            <ul aria-label="O seu plano" className="flex h-24">
                {PART_KEYS.map((key, i) => {
                    const on = active.includes(key);
                    return (
                        <li key={key} style={{ flexGrow: Math.max(split[i], 1) }}
                            className={`basis-0 min-w-[86px] sm:min-w-[110px] px-3 sm:px-5 py-3 ${on ? PARTS[key].tone : 'bg-gray-100 text-gray-600'}`}>
                            <p className="text-[12.5px] sm:text-[14px] font-bold leading-tight">{PARTS[key].name}</p>
                            <p className="text-[13px] tabular-nums mt-0.5">{split[i]}%</p>
                        </li>
                    );
                })}
            </ul>
            <div className="px-5 sm:px-6 py-6">
                <h3 className="text-[18px] font-bold tracking-tight text-gray-900 text-balance">{title}</h3>
                <p className="text-[14px] leading-relaxed text-gray-600 mt-1 max-w-[60ch]">{children}</p>
                <div className="mt-5">{action}</div>
            </div>
        </section>
    );
}
