import catalog from '../../data/finance.json';

export const EXPENSE_GROUPS = catalog.expense_groups;
export const CATEGORIES = EXPENSE_GROUPS.flatMap(g => g.categories.map(c => c.value));
export const SOURCE_LABELS = Object.fromEntries(catalog.income_sources.map(s => [s.value, s.label]));

const LABELS = Object.fromEntries(EXPENSE_GROUPS.flatMap(g => g.categories.map(c => [c.value, c.label])));
const ONE_OFF = new Set(catalog.income_sources.filter(s => s.one_off).map(s => s.value));

export const categoryLabel = (value) => LABELS[value] ?? value;

/** Bonuses and odd jobs must not be budgeted as if they came every month. */
export const frequencyForSource = (source, current) => {
    if (ONE_OFF.has(source)) return 'unico';
    return current === 'unico' ? 'mensal' : current;
};

/** Grouped <option>s; `include` narrows the list to the categories given. */
export function CategoryOptions({ include }) {
    const allowed = include ? new Set(include) : null;
    return EXPENSE_GROUPS.map(g => {
        const items = g.categories.filter(c => !allowed || allowed.has(c.value));
        return items.length > 0 && (
            <optgroup key={g.key} label={g.label}>
                {items.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </optgroup>
        );
    });
}
