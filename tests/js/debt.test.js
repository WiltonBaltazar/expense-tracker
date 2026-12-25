import test from 'node:test';
import assert from 'node:assert/strict';
import { firstPayment, monthYear, paymentFor, payoff } from '../../resources/js/lib/debt.js';

test('payoff counts the months and leaves the rest for the last payment', () => {
    assert.deepEqual(payoff(30000, 4000, '2026-05'), { months: 8, last: 2000, end: '2026-12' });
    assert.deepEqual(payoff(12000, 4000, '2026-11'), { months: 3, last: 4000, end: '2027-01' });
    assert.deepEqual(payoff(0.3, 0.1, '2026-05'), { months: 3, last: 0.1, end: '2026-07' });
    assert.deepEqual(payoff(500, 4000, '2026-05'), { months: 1, last: 500, end: '2026-05' });
});

test('payoff has no answer without a payment and no date past fifty years', () => {
    assert.equal(payoff(1000, 0, '2026-05'), null);
    assert.equal(payoff(1000, '', '2026-05'), null);
    assert.equal(payoff(0, 100, '2026-05'), null);
    assert.equal(payoff(1000000, 1, '2026-05').end, null);
});

test('paymentFor ends in the months asked for, never later', () => {
    assert.equal(paymentFor(30000, 9), 3334);
    for (const owed of [10, 999.99, 30000, 1234567.89]) {
        for (let months = 1; months <= 60; months++) {
            const actual = payoff(owed, paymentFor(owed, months), '2026-05').months;
            // Tiny debts cannot be cut into every number of equal cents, so they may end sooner
            assert.ok(owed < 1000 ? actual <= months : actual === months, `${owed} in ${months}: ${actual}`);
        }
    }
});

test('a month already paid pushes the start forward', () => {
    assert.equal(firstPayment({ paid_this_month: true }, '2026-12'), '2027-01');
    assert.equal(firstPayment({ paid_this_month: false }, '2026-12'), '2026-12');
    assert.equal(monthYear('2027-03'), 'março de 2027');
});
