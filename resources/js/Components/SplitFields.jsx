import { PARTS } from '@/lib/parts';

/**
 * The divided income: each part takes its share of the space, as on the landing page.
 * parts: [{ key, share, label, value, note, used, over }] where `used` (0 to 1) fills the line under the amount.
 */
export default function SplitFields({ parts, label }) {
    return (
        <ul aria-label={label} className="flex flex-col sm:flex-row min-h-[276px] sm:min-h-[172px]">
            {parts.map(({ key, share, label: percent, value, note, used = null, over = false }) => {
                const part = PARTS[key];
                return (
                    <li key={key} style={{ flexGrow: Math.max(share, 1) }}
                        className={`${part.tone} relative basis-[92px] sm:basis-0 sm:min-w-[182px] flex sm:flex-col items-center sm:items-stretch justify-between gap-3 px-5 pt-3 sm:pt-4 ${used === null ? 'pb-4' : 'pb-7'} transition-[flex-grow] duration-500 motion-reduce:transition-none`}>
                        <div>
                            <p className="text-[15px] font-bold leading-tight">{part.name}</p>
                            <p className={`text-[13.5px] tabular-nums mt-0.5 ${part.soft}`}>{percent}</p>
                        </div>
                        <div className="text-right sm:text-left">
                            <p className={`whitespace-nowrap text-[17px] sm:text-[18px] font-bold leading-tight tracking-[-0.02em] tabular-nums ${over ? 'inline-block rounded bg-white px-2 py-0.5 text-red-700' : ''}`}>{value}</p>
                            <p className={`text-[13px] leading-snug tabular-nums mt-1 ${part.soft}`}>{note}</p>
                        </div>
                        {used !== null && (
                            <span aria-hidden="true" className="absolute inset-x-5 bottom-3 h-1.5 overflow-hidden rounded-full bg-black/15">
                                <span className={`block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${over ? 'bg-red-600' : 'bg-current'}`} style={{ width: `${Math.min(1, Math.max(0, used)) * 100}%` }} />
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
