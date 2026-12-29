export default function MetricCard({ title, value, helper }) {
    return (
        <div className="rounded-xl border border-black/7 bg-white p-5 shadow-sm">
            <p className="text-[13px] font-semibold text-slate-600">{title}</p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{helper}</p>
        </div>
    );
}
