import React from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
} from 'lucide-react';
import type { Customer } from '../types';
import type { AppNotificationStatus } from '../lib/notifications';
import {
  addDaysISO,
  formatGermanDate,
  getCustomerReminderStatus,
  getTodayISO,
} from '../lib/reminders';

interface RemindersViewProps {
  customers: Customer[];
  notificationPermission: AppNotificationStatus;
  onRequestNotifications: () => Promise<void>;
  onSelectCustomer: (customerId: string) => void;
  onUpdateCustomer: (customer: Customer) => Promise<void>;
}

export const RemindersView: React.FC<RemindersViewProps> = ({
  customers,
  notificationPermission,
  onRequestNotifications,
  onSelectCustomer,
  onUpdateCustomer,
}) => {
  const items = customers
    .map((c) => ({ customer: c, status: getCustomerReminderStatus(c) }))
    .filter((item) => item.status.severity !== 'none')
    .sort((a, b) => {
      const rank = {
        overdue: 0,
        due_today: 1,
        upcoming: 2,
        scheduled: 3,
        none: 4,
      };
      if (rank[a.status.severity] !== rank[b.status.severity]) {
        return rank[a.status.severity] - rank[b.status.severity];
      }
      return (a.customer.reminderDate || '9999-12-31').localeCompare(
        b.customer.reminderDate || '9999-12-31'
      );
    });

  const handleCompleteReplacement = async (customer: Customer) => {
    const today = getTodayISO();
    await onUpdateCustomer({
      ...customer,
      needsReplacement: false,
      replacementParts: '',
      lastMaintenanceDate: today,
      reminderDate: addDaysISO(today, 180),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSnooze7Days = async (customer: Customer) => {
    const base = customer.reminderDate && customer.reminderDate >= getTodayISO()
      ? customer.reminderDate
      : getTodayISO();
    await onUpdateCustomer({
      ...customer,
      reminderDate: addDaysISO(base, 7),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Automatische Erinnerungen
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Alle Kunden mit bevorstehendem Teileaustausch oder individuellem Wartungsdatum.
          </p>
        </div>

        {notificationPermission !== 'unsupported' && notificationPermission !== 'granted' && (
          <button
            type="button"
            onClick={onRequestNotifications}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Bell className="h-4 w-4 text-[#0F4C5C]" />
            <span>Android-Benachrichtigungen aktivieren</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Keine offenen Austauscherinnerungen
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Sobald Sie bei einem Kunden ein Erinnerungsdatum setzen oder einen Teileaustausch vormerken, erscheint der Termin hier automatisch.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {items.map(({ customer, status }) => {
            const isUrgent =
              status.severity === 'overdue' || status.severity === 'due_today';

            return (
              <div
                key={customer.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <button
                  type="button"
                  onClick={() => onSelectCustomer(customer.id)}
                  className="flex flex-1 items-start gap-3 text-left"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isUrgent
                        ? 'bg-red-50 text-red-700'
                        : status.severity === 'upcoming'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-[#0F4C5C]'
                    }`}
                  >
                    {isUrgent ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <Clock className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {customer.company || customer.name}
                      </h3>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 sm:hidden" />
                    </div>

                    <p
                      className={`mt-0.5 text-sm font-semibold ${
                        status.severity === 'overdue'
                          ? 'text-red-700'
                          : status.severity === 'due_today' || status.severity === 'upcoming'
                          ? 'text-amber-800'
                          : 'text-slate-700'
                      }`}
                    >
                      {status.label}
                      {customer.reminderDate ? ` · ${formatGermanDate(customer.reminderDate)}` : ''}
                    </p>

                    <p className="mt-1 text-xs text-slate-600">
                      {customer.equipmentName || 'Anlage nicht angegeben'}
                      {customer.needsReplacement && customer.replacementParts
                        ? ` · Austausch: ${customer.replacementParts}`
                        : customer.needsReplacement
                        ? ' · Bauteil-Austausch vorgemerkt'
                        : ''}
                    </p>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSnooze7Days(customer)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>+7 Tage</span>
                  </button>

                  {customer.needsReplacement && (
                    <button
                      type="button"
                      onClick={() => handleCompleteReplacement(customer)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Erledigt</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectCustomer(customer.id)}
                    className="hidden sm:inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-100 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 whitespace-nowrap"
                  >
                    <span>Öffnen</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
