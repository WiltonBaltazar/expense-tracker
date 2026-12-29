/**
 * The split a visitor sets on the landing page, kept until they create the account.
 * It stays in this tab only, so nobody's income ends up in a link or a server log.
 */
const KEY = 'fintrack.split';

export const DEFAULT_SPLIT = [50, 30, 20];

export function readSplitDraft() {
    try {
        const { income, split } = JSON.parse(sessionStorage.getItem(KEY));
        const valid = Number.isInteger(income) && income >= 0
            && split.length === 3 && split.every((n) => Number.isInteger(n) && n >= 0)
            && split[0] + split[1] + split[2] === 100;
        return valid ? { income, split } : null;
    } catch {
        return null;
    }
}

export function saveSplitDraft(draft) {
    try { sessionStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* private mode: the account starts at 50/30/20 */ }
}

export function clearSplitDraft() {
    try { sessionStorage.removeItem(KEY); } catch { /* nothing was stored */ }
}

/** Amounts for each part; the last one absorbs the rounding so they always add up. */
export function splitAmounts(income, split) {
    const needs = Math.round((income * split[0]) / 100);
    const wants = Math.round((income * split[1]) / 100);
    return [needs, wants, income - needs - wants];
}
