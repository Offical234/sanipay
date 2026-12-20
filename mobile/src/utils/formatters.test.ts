import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatNaira,
  normalizeWallet,
  normalizeTransaction,
  isValidNigerianPhone,
} from './formatters.ts';

describe('mobile utils/formatters', () => {
  it('formatNaira formats kobo to Naira string and handles NaN', () => {
    assert.equal(formatNaira(0), '₦0.00');
    assert.equal(formatNaira(500000), '₦5,000.00');
    assert.equal(formatNaira(Number.NaN), '₦0.00');
  });

  it('normalizeWallet maps walletId and string balanceKobo', () => {
    const wallet = normalizeWallet({
      walletId: 'wlt-1',
      balanceKobo: '250000',
      currency: 'NGN',
    });
    assert.equal(wallet.id, 'wlt-1');
    assert.equal(wallet.balanceKobo, 250000);
    assert.equal(wallet.balanceFormatted, '₦2,500.00');
  });

  it('normalizeTransaction builds description from title/subtitle and formats kobo', () => {
    const tx = normalizeTransaction({
      id: 'tx-1',
      reference: 'SP_AIR_123',
      type: 'AIRTIME',
      status: 'SUCCESS',
      title: 'MTN Airtime',
      subtitle: '08012345678',
      amountKobo: '100000',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    assert.equal(tx.amountKobo, 100000);
    assert.equal(tx.amountFormatted, '₦1,000.00');
    assert.equal(tx.description, 'MTN Airtime · 08012345678');
  });

  it('isValidNigerianPhone validates 11-digit Nigerian mobile numbers', () => {
    assert.equal(isValidNigerianPhone('08012345678'), true);
    assert.equal(isValidNigerianPhone(' 09123456789 '), true);
    assert.equal(isValidNigerianPhone('06012345678'), false);
    assert.equal(isValidNigerianPhone('0801234567'), false);
  });
});
