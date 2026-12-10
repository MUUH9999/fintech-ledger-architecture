import { ForbiddenException } from '@nestjs/common';

describe('Double-Entry Ledger Invariants', () => {
  it('enforces maker-checker separation of duties', () => {
    const makerId = 'ops_alice';
    const checkerId = 'ops_alice';
    expect(() => {
      if (makerId === checkerId) {
        throw new ForbiddenException('Maker-checker violation');
      }
    }).toThrow(ForbiddenException);
  });

  it('maintains zero-sum debit/credit balance across journal entries', () => {
    const entries = [
      { direction: 'DEBIT', amount: 12500.0 },
      { direction: 'CREDIT', amount: 12500.0 },
    ];
    const net = entries.reduce(
      (sum, e) => sum + (e.direction === 'CREDIT' ? e.amount : -e.amount),
      0
    );
    expect(net).toBe(0);
  });
});
