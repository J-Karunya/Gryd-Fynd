'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import type { TenantMembership } from '@/types/auth';

export function FinanceSubNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isFinanceOrAdmin =
    user?.globalRoles?.includes('PLATFORM_ADMIN') ||
    user?.globalRoles?.includes('FINANCE_MANAGER') ||
    user?.memberships?.some((m: TenantMembership) => m.role === 'FINANCE_MANAGER');

  const links = [
    { href: '/owner/finance/summary', label: 'Owner Financial Summary' },
    { href: '/owner/finance/settlements', label: 'Settlements & Accruals' },
    { href: '/owner/finance/documents', label: 'Financial Documents' },
    { href: '/admin/finance/ledger', label: 'General Ledger' },
    { href: '/admin/finance/trial-balance', label: 'Trial Balance & Integrity' },
    { href: '/admin/finance/posting-review', label: 'Posting Queue & Backfill' },
    { href: '/admin/finance/reconciliation', label: 'Reconciliation Cases' },
  ];

  return (
    <div className="mb-6 space-y-3">
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between flex-wrap gap-2">
        <span>
          <strong>Financial Safeguards Active:</strong> Double-entry accounting is enabled. Statutory GST invoicing and
          bank transfer / Razorpay Route payout execution remain <strong>DISABLED</strong> pending commercial activation.
        </span>
        {!isFinanceOrAdmin && (
          <span className="font-semibold text-amber-800">Owner Read-Only View for Settlement Preparation</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const active = pathname === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
