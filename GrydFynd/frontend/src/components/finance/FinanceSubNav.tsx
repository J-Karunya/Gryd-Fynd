'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { hasAdminAccess, hasFinanceAccess } from '@/lib/auth/roles';

export function FinanceSubNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isFinanceOrAdmin = hasFinanceAccess(user) || hasAdminAccess(user);
  const backHref = hasAdminAccess(user) ? '/admin/dashboard' : '/owner/dashboard';
  const backLabel = hasAdminAccess(user) ? 'Admin Dashboard' : 'Owner Dashboard';

  const ownerLinks = [
    { href: '/owner/finance/summary', label: 'Finance Summary' },
    { href: '/owner/finance/settlements', label: 'Settlements & Accruals' },
    { href: '/owner/finance/documents', label: 'Documents & Receipts' },
  ];

  const adminLinks = [
    { href: '/admin/finance/ledger', label: 'General Ledger' },
    { href: '/admin/finance/trial-balance', label: 'Trial Balance' },
    { href: '/admin/finance/posting-review', label: 'Posting Queue' },
    { href: '/admin/finance/reconciliation', label: 'Reconciliation Cases' },
  ];

  const links = isFinanceOrAdmin ? [...ownerLinks, ...adminLinks] : ownerLinks;

  return (
    <div className="mb-6 space-y-3 animate-fade-up">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link href={backHref} className="text-brand-600 hover:underline font-medium">
          ← Back to {backLabel}
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-800">Finance</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const active = pathname === l.href;
          const isAdminLink = l.href.startsWith('/admin/');
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all duration-150 ${
                active
                  ? isAdminLink
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20'
                    : 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-600/20'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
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
