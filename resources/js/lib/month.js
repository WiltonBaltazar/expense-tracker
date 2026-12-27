/** Months as "YYYY-MM" keys. */
export const shiftMonth = (key, offset) => {
    const [year, month] = key.split('-').map(Number);
    const index = year * 12 + month - 1 + offset;
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

export const monthRange = (from, to) => {
    const keys = [];
    for (let key = from; key <= to; key = shiftMonth(key, 1)) keys.push(key);
    return keys;
};

export const monthLabel = (key) => {
    const [year, month] = key.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
};

export const currentMonthKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};
