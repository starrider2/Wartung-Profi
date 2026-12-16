import type { Customer, ReminderSeverity, ReminderStatus } from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseDateISO: string, days: number): string {
  const [y, m, d] = baseDateISO.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  date.setDate(date.getDate() + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatGermanDate(dateISO: string | null | undefined): string {
  if (!dateISO) return '—';
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatGermanDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Noch nie';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function diffDaysFromToday(dateISO: string): number {
  const todayStr = getTodayISO();
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const [dy, dm, dd] = dateISO.split('-').map(Number);
  const today = new Date(ty, tm - 1, td);
  const target = new Date(dy, dm - 1, dd);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

export function getCustomerReminderStatus(customer: Customer): ReminderStatus {
  if (!customer.reminderDate && !customer.needsReplacement) {
    return {
      severity: 'none',
      daysUntil: null,
      label: 'Kein Termin hinterlegt',
    };
  }

  if (customer.needsReplacement && !customer.reminderDate) {
    return {
      severity: 'due_today',
      daysUntil: 0,
      label: 'Austausch erforderlich (ohne Datum)',
    };
  }

  const dateISO = customer.reminderDate as string;
  const days = diffDaysFromToday(dateISO);
  const lead = customer.reminderLeadDays ?? 3;

  let severity: ReminderSeverity = 'scheduled';
  let label = `Geplant am ${formatGermanDate(dateISO)}`;

  if (days < 0) {
    severity = 'overdue';
    const overdueDays = Math.abs(days);
    label = overdueDays === 1 ? 'Seit 1 Tag überfällig' : `Seit ${overdueDays} Tagen überfällig`;
  } else if (days === 0) {
    severity = 'due_today';
    label = 'Heute fällig';
  } else if (days <= Math.max(lead, 7)) {
    severity = 'upcoming';
    label = days === 1 ? 'Morgen fällig' : `In ${days} Tagen fällig`;
  }

  if (customer.needsReplacement && severity === 'scheduled') {
    label = `Austausch geplant · ${formatGermanDate(dateISO)}`;
  }

  return {
    severity,
    daysUntil: days,
    label,
  };
}

export function isActionableReminder(customer: Customer): boolean {
  const status = getCustomerReminderStatus(customer);
  return (
    status.severity === 'overdue' ||
    status.severity === 'due_today' ||
    status.severity === 'upcoming' ||
    customer.needsReplacement
  );
}
