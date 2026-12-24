/** Spreads one income over several months and checks it against the bills due in each. */

const cents = (v) => Math.round(Number(v || 0) * 100);

export function addMonths(key, n) {
    const [y, m] = key.split('-').map(Number);
    const i = y * 12 + (m - 1) + n;
    return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
}

export const monthsBetween = (a, b) => {
    const [ay, am] = a.split('-').map(Number);
    const [by, bm] = b.split('-').map(Number);
    return (by - ay) * 12 + (bm - am);
};

/** @returns monthly rows plus totals; money in meticais, exact to the cent */
export function simulate({ amount, months, start, wantsPct, savingsPct, otherIncome }, bills = {}) {
    const total = cents(amount);
    const other = cents(otherIncome);
    const base = Math.floor(total / months);
    let saved = 0;

    const rows = Array.from({ length: months }, (_, i) => {
        const key = addMonths(start, i);
        // The last month takes the leftover cents, so the parts always add up
        const share = i === months - 1 ? total - base * (months - 1) : base;
        const save = Math.round((share * savingsPct) / 100);
        const wants = Math.min(share - save, Math.round((share * wantsPct) / 100));
        const due = cents(bills[key]);
        saved += save;

        return {
            key,
            share: share / 100,
            save: save / 100,
            wants: wants / 100,
            needs: (share - save - wants) / 100,
            other: other / 100,
            bills: due / 100,
            free: (share - save + other - due) / 100,
            saved: saved / 100,
        };
    });

    return { rows, saved: saved / 100, short: rows.filter((r) => r.free < 0) };
}

const fits = (plan, bills) => simulate(plan, bills).short.length === 0;

/** The longest spread, up to `limit` months, where every month covers its bills. */
export function longestSpread(plan, bills, limit) {
    for (let months = limit; months >= 2; months--) {
        if (fits({ ...plan, months }, bills)) return months;
    }
    return null;
}

/** The most that can be saved, up to the current choice, without leaving bills unpaid. */
export function affordableSavings(plan, bills) {
    for (let savingsPct = plan.savingsPct; savingsPct >= 0; savingsPct--) {
        if (fits({ ...plan, savingsPct }, bills)) return savingsPct;
    }
    return null;
}
