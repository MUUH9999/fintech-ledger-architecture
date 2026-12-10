'use client';

import React, { useState } from 'react';

type ApprovalStatus = 'PENDING_CHECKER' | 'APPROVED' | 'REJECTED';

interface JournalEntry {
  id: string;
  referenceCode: string;
  amount: string;
  currency: string;
  makerId: string;
  checkerId: string | null;
  status: ApprovalStatus;
  createdAt: string;
}

const INITIAL_TRANSACTIONS: JournalEntry[] = [
  {
    id: 'tx_01',
    referenceCode: 'PAYOUT-2026-8841',
    amount: '12500.00',
    currency: 'USD',
    makerId: 'ops_alice',
    checkerId: null,
    status: 'PENDING_CHECKER',
    createdAt: '2026-12-10T01:15:00Z',
  },
  {
    id: 'tx_02',
    referenceCode: 'SETTLE-2026-8839',
    amount: '4820.50',
    currency: 'USD',
    makerId: 'ops_bob',
    checkerId: 'lead_claire',
    status: 'APPROVED',
    createdAt: '2026-12-10T00:42:00Z',
  },
];

export default function LedgerAuditDashboard() {
  const [currentOperator] = useState<string>('ops_alice');
  const [entries, setEntries] = useState<JournalEntry[]>(INITIAL_TRANSACTIONS);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const handleApprove = (entry: JournalEntry) => {
    setErrorBanner(null);
    if (entry.makerId === currentOperator) {
      setErrorBanner(
        `Maker-Checker Policy Enforced: Operator "${currentOperator}" initiated ${entry.referenceCode} and cannot self-approve.`
      );
      return;
    }

    setEntries((prev) =>
      prev.map((item) =>
        item.id === entry.id ? { ...item, status: 'APPROVED', checkerId: currentOperator } : item
      )
    );
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Double-Entry Ledger & Maker-Checker Audit</h1>
            <p className="text-sm text-slate-400">Zero-sum journal verification & dual-control disbursement queue</p>
          </div>
          <span className="mt-2 sm:mt-0 text-xs font-mono bg-slate-900 border border-slate-700 px-3 py-1.5 rounded">
            Active Session: {currentOperator}
          </span>
        </header>

        {errorBanner && (
          <div role="alert" className="bg-rose-950/70 border border-rose-700 text-rose-200 px-4 py-3 rounded text-sm">
            {errorBanner}
          </div>
        )}

        <section className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Maker</th>
                <th className="px-4 py-3">Checker</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-950">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-4 py-3 font-mono text-xs">{entry.referenceCode}</td>
                  <td className="px-4 py-3 font-medium">
                    {entry.amount} {entry.currency}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{entry.makerId}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">{entry.checkerId ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        entry.status === 'APPROVED'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {entry.status === 'PENDING_CHECKER' ? (
                      <button
                        onClick={() => handleApprove(entry)}
                        className="px-3 py-1 rounded text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition"
                      >
                        Approve
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
