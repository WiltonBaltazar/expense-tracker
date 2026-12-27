import { DialogTitle } from '@headlessui/react';

export const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700';
export const card = 'bg-white rounded-xl border border-black/7 shadow-sm';
export const label = 'block text-[13px] font-semibold text-gray-700 mb-1.5';
export const field = 'w-full min-h-[44px] px-3 py-2 rounded-lg bg-gray-50 border border-black/10 text-[14px] text-gray-900 focus:border-brand-700 focus:ring-2 focus:ring-brand-500/20 focus:bg-white';
export const filled = `inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-brand-800 text-white text-[14px] font-semibold hover:bg-brand-900 disabled:opacity-50 transition-colors ${focus}`;
export const tinted = `inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-brand-50 text-brand-800 text-[14px] font-semibold hover:bg-brand-100 disabled:opacity-50 transition-colors ${focus}`;
export const quiet = `min-h-[44px] px-2 rounded text-[13px] font-semibold hover:underline ${focus}`;

export const money = (v) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 }) + ' MT';
export const date = (iso) => iso.split('-').reverse().join('/');
export const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function FieldError({ id, children }) {
    return children ? <p id={id} role="alert" className="text-[13px] text-red-600 mt-1">{children}</p> : null;
}

export function Sheet({ title, onClose, children }) {
    return (
        <div className="bg-white rounded-2xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
                <DialogTitle className="text-[18px] font-bold text-gray-900 break-words min-w-0">{title}</DialogTitle>
                <button type="button" onClick={onClose} aria-label="Fechar" className={`-m-2 w-11 h-11 flex-none flex items-center justify-center rounded text-gray-500 hover:text-gray-900 ${focus}`}>
                    <svg aria-hidden="true" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            {children}
        </div>
    );
}
