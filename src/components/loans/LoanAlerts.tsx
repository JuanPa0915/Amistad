import { useEffect, useState } from 'react';
import type { Loan, Client, Payment } from '../../types/loan.types';
import {
  calculateLoanSummary,
  formatMoney,
  formatDate,
  getDaysUntilDue,
  getLoanDueDate,
} from '../../lib/loanCalculations';

const STORAGE_KEY = 'cobranzas-pro:alerts-expanded';

interface LoanAlertsProps {
  loans: Loan[];
  payments: Payment[];
  getClient: (id: string) => Client | undefined;
  onSelectLoan: (loanId: string) => void;
}

interface AlertItem {
  loan: Loan;
  client?: Client;
  days: number;
  debt: number;
}

interface AlertListProps {
  tone: 'amber' | 'red';
  title: string;
  items: AlertItem[];
  onSelectLoan: (loanId: string) => void;
}

const TONE_TEXT = {
  amber: 'text-amber-600',
  red: 'text-red-600',
} as const;

function readStoredExpanded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function daysLabel(days: number): string {
  if (days < 0) {
    const elapsed = Math.abs(days);
    return elapsed === 1 ? 'Venció hace 1 día' : `Venció hace ${elapsed} días`;
  }
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Faltan ${days} días`;
}

function AlertList({ tone, title, items, onSelectLoan }: AlertListProps) {
  return (
    <div className="mb-2 last:mb-0">
      <p className={`px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wide ${TONE_TEXT[tone]}`}>
        {title}
      </p>
      <div className="flex flex-col gap-0.5">
        {items.map(({ loan, client, days, debt }) => (
          <button
            key={loan.id}
            onClick={() => onSelectLoan(loan.id)}
            className="w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-gray-50"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-gray-800">
                  {client?.name ?? 'Cliente desconocido'}
                </p>
                <p className="text-[11px] text-gray-400">
                  Vence el {formatDate(getLoanDueDate(loan).toISOString())}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-semibold text-gray-700">{formatMoney(debt)}</p>
                <p className={`text-[11px] font-medium ${TONE_TEXT[tone]}`}>{daysLabel(days)}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function LoanAlerts({
  loans, payments, getClient, onSelectLoan,
}: LoanAlertsProps) {
  const [expanded, setExpanded] = useState(readStoredExpanded);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(expanded));
    } catch {
      // Si el navegador bloquea localStorage, la alerta sigue funcionando.
    }
  }, [expanded]);

  const alerts: AlertItem[] = [];

  for (const loan of loans) {
    if (loan.status !== 'active') continue;
    const summary = calculateLoanSummary(loan, payments);
    if (summary.totalDebt <= 0) continue;

    const days = getDaysUntilDue(loan);
    if (days <= 10) {
      alerts.push({
        loan,
        client: getClient(loan.client_id),
        days,
        debt: summary.totalDebt,
      });
    }
  }

  if (alerts.length === 0) return null;

  const overdue = alerts.filter((item) => item.days < 0).sort((a, b) => a.days - b.days);
  const dueSoon = alerts.filter((item) => item.days >= 0).sort((a, b) => a.days - b.days);
  const total = alerts.length;
  const hasOverdue = overdue.length > 0;

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="fixed left-0 top-24 z-40 flex h-10 w-10 items-center justify-center rounded-r-xl
                   border border-l-0 border-amber-200 bg-white/95 text-amber-700 shadow-md
                   backdrop-blur transition-colors hover:bg-amber-50"
        title="Ver alertas de vencimiento"
        aria-label={`Ver ${total} alertas de vencimiento`}
        aria-expanded={false}
        aria-controls="loan-alerts-panel"
      >
        <span className="relative flex items-center justify-center">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className={`absolute -right-2.5 -top-2.5 flex h-4 min-w-4 items-center justify-center
                            rounded-full px-1 text-[10px] font-bold text-white
                            ${hasOverdue ? 'bg-red-500' : 'bg-amber-500'}`}>
            {total > 9 ? '9+' : total}
          </span>
        </span>
      </button>
    );
  }

  return (
    <aside
      id="loan-alerts-panel"
      className="animate-slide-in-left fixed left-0 top-20 z-40 flex w-[19rem] max-w-[calc(100vw-1rem)] flex-col
                 overflow-hidden rounded-r-2xl border border-l-0 border-amber-200 bg-white shadow-xl"
    >
      <div className="flex items-start justify-between gap-2 border-b border-gray-100 bg-amber-50/70 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
                            ${hasOverdue ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-gray-800">Alertas de vencimiento</h2>
            <p className="text-[11px] text-gray-500">
              {total} préstamo{total !== 1 ? 's' : ''} por revisar
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="shrink-0 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-white hover:text-gray-700"
          title="Ocultar alertas"
          aria-label="Ocultar alertas"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      <div className="max-h-[55vh] overflow-y-auto p-2">
        {overdue.length > 0 && (
          <AlertList
            tone="red"
            title={`Vencidos (${overdue.length})`}
            items={overdue}
            onSelectLoan={onSelectLoan}
          />
        )}
        {dueSoon.length > 0 && (
          <AlertList
            tone="amber"
            title={`Por vencer (${dueSoon.length})`}
            items={dueSoon}
            onSelectLoan={onSelectLoan}
          />
        )}
      </div>

      <div className="border-t border-gray-100 px-3 py-2 text-[10px] text-gray-400">
        Se muestran los préstamos que vencen en 10 días o menos.
      </div>
    </aside>
  );
}
