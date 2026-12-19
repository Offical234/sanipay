import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatNairaFromKobo,
  formatDateTime,
  formatDateShort,
  getStatusTheme,
  cn,
} from './utils.ts';

describe('admin lib/utils', () => {
  it('formatNairaFromKobo formats numeric, string, and bigint kobo values', () => {
    assert.equal(formatNairaFromKobo(0), '₦0.00');
    assert.equal(formatNairaFromKobo(null), '₦0.00');
    assert.equal(formatNairaFromKobo(undefined), '₦0.00');
    assert.equal(formatNairaFromKobo('not-a-number'), '₦0.00');
    assert.equal(formatNairaFromKobo(500000), '₦5,000.00');
    assert.equal(formatNairaFromKobo('125050'), '₦1,250.50');
    assert.equal(formatNairaFromKobo(BigInt('1000000')), '₦10,000.00');
  });

  it('formatDateTime handles empty, invalid, object, and valid inputs', () => {
    assert.equal(formatDateTime(null), '—');
    assert.equal(formatDateTime(''), '—');
    assert.equal(formatDateTime('invalid-date'), '—');
    assert.equal(formatDateTime({}), '—');
    const formatted = formatDateTime('2026-01-15T10:30:00.000Z');
    assert.notEqual(formatted, '—');
    assert.ok(formatted.includes('2026'));
  });

  it('formatDateShort handles empty, invalid, and valid Date inputs', () => {
    assert.equal(formatDateShort(undefined), '—');
    assert.equal(formatDateShort('bad'), '—');
    assert.equal(formatDateShort({ foo: 'bar' }), '—');
    const formatted = formatDateShort(new Date('2026-06-01T00:00:00.000Z'));
    assert.notEqual(formatted, '—');
    assert.ok(formatted.includes('2026'));
  });

  it('getStatusTheme maps known statuses case-insensitively and falls back', () => {
    assert.equal(getStatusTheme('success').text, 'text-emerald-400');
    assert.equal(getStatusTheme('FAILED').text, 'text-rose-400');
    assert.equal(getStatusTheme('pending').text, 'text-amber-400');
    assert.equal(getStatusTheme('REFUNDED').text, 'text-purple-400');
    assert.equal(getStatusTheme('UNKNOWN').text, 'text-gray-400');
  });

  it('cn merges tailwind classes cleanly', () => {
    assert.equal(cn('px-2 py-1', 'px-4'), 'py-1 px-4');
  });
});
