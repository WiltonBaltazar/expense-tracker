import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths, affordableSavings, longestSpread, monthsBetween, simulate } from '../../resources/js/lib/incomePlan.js';

const plan = { amount: 60000, months: 6, start: '2026-11', wantsPct: 30, savingsPct: 20, otherIncome: 0 };

test('splits the income into months that cross the year', () => {
    const { rows, saved } = simulate(plan, { '2027-01': 5000 });
    assert.deepEqual(rows.map((r) => r.key), ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04']);
    assert.deepEqual([rows[0].share, rows[0].needs, rows[0].wants, rows[0].save, rows[0].free], [10000, 5000, 3000, 2000, 8000]);
    assert.equal(rows[2].free, 3000);
    assert.equal(rows[5].saved, 12000);
    assert.equal(saved, 12000);
});

test('no cent is lost, whatever the split', () => {
    for (const amount of [100, 0.05, 99999.99, 1234.57]) {
        for (const months of [2, 3, 7, 24]) {
            for (const [wantsPct, savingsPct] of [[33, 33], [0, 100], [51, 49], [100, 0]]) {
                const { rows } = simulate({ ...plan, amount, months, wantsPct, savingsPct });
                const sum = rows.reduce((t, r) => t + Math.round(r.share * 100), 0);
                assert.equal(sum, Math.round(amount * 100));
                rows.forEach((r) => {
                    assert.equal(Math.round((r.needs + r.wants + r.save) * 100), Math.round(r.share * 100));
                    assert.ok(r.needs >= 0 && r.wants >= 0 && r.save >= 0);
                });
            }
        }
    }
});

test('finds the change that covers the bills', () => {
    const bills = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [addMonths('2026-11', i), 9000]));
    assert.equal(simulate(plan, bills).short.length, 6);
    assert.equal(longestSpread(plan, bills, 24), 5); // 12000 a month, less 20%
    assert.equal(affordableSavings(plan, bills), 10);
    assert.equal(longestSpread({ ...plan, amount: 1000 }, bills, 24), null);
    assert.equal(affordableSavings({ ...plan, amount: 1000 }, bills), null);
    assert.equal(simulate({ ...plan, otherIncome: 1000 }, bills).short.length, 0);
});

test('counts months between keys', () => {
    assert.equal(monthsBetween('2026-11', '2027-02'), 3);
    assert.equal(monthsBetween('2027-02', '2026-11'), -3);
});
