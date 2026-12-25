/** How long a debt takes to pay, worked out in cents so the last payment is exact. */
import { addMonths } from './incomePlan.js';

const cents = (v) => Math.round(Number(v || 0) * 100);

const NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const monthYear = (key) => `${NAMES[Number(key.slice(5)) - 1]} de ${key.slice(0, 4)}`;

/** Beyond this a date says nothing useful: 50 years. */
export const MAX_MONTHS = 600;

/** @returns {{months: number, last: number, end: string|null}|null} null when nothing is paid or owed */
export function payoff(remaining, monthly, start) {
    const owed = cents(remaining);
    const pay = cents(monthly);
    if (owed <= 0 || pay <= 0) return null;

    const months = Math.ceil(owed / pay);
    return { months, last: (owed - pay * (months - 1)) / 100, end: months <= MAX_MONTHS ? addMonths(start, months - 1) : null };
}

/** The payment that clears the debt in `months`, in whole meticais unless that would end it sooner. */
export function paymentFor(remaining, months) {
    const owed = cents(remaining);
    const whole = Math.ceil(owed / months / 100) * 100;
    return (Math.ceil(owed / whole) === months ? whole : Math.ceil(owed / months)) / 100;
}

/** This month's payment already made means the next one is due next month. */
export const firstPayment = (debt, currentMonth) => (debt.paid_this_month ? addMonths(currentMonth, 1) : currentMonth);
