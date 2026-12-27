import assert from 'node:assert/strict';
import { test } from 'node:test';
import { monthRange, shiftMonth } from '../../resources/js/lib/month.js';

test('shifts months across years', () => {
    assert.equal(shiftMonth('2026-12', 1), '2027-01');
    assert.equal(shiftMonth('2026-01', -1), '2025-12');
    assert.equal(shiftMonth('2026-05', 24), '2028-05');
});

test('lists every month between two, inclusive', () => {
    assert.deepEqual(monthRange('2025-11', '2026-02'), ['2025-11', '2025-12', '2026-01', '2026-02']);
    assert.deepEqual(monthRange('2026-02', '2026-01'), []);
});
