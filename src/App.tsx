import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  Users,
  WifiOff,
  Wrench,
} from 'lucide-react';
import type { Customer, MaintenanceLog, MaintenancePhoto } from './types';
import {
  deleteCustomerLocal,
  deleteLogLocal,
  getAllCustomers,
  getAllLogs,
  getMetaValue,
  getPendingSyncOps,
  saveCustomerLocal,
  saveLogLocal,
  setMetaValue,
} from './lib/db';
import { performSync } from './lib/sync';
import {
  formatGermanDate,
  getCustomerReminderStatus,
  getTodayISO,
} from './lib/reminders';
import { exportMaintenanceReportPDF } from './lib/pdfExport';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { PWAInstallButton } from './components/PWAInstallButton';
import { CustomerFormModal } from './components/CustomerFormModal';
import { MaintenanceFormModal } from './components/MaintenanceFormModal';
import { CustomerDetail } from './components/CustomerDetail';
import { RemindersView } from './components/RemindersView';
import { SyncAndExportView } from './components/SyncAndExportView';
import { PhotoLightbox } from './components/PhotoLightbox';

type ActiveTab = 'customers' | 'reminders' | 'sync';
type CustomerFilter = 'all' | 'replacement' | 'upcoming';

export default function App() {
  const isBrowserOnline = useOnlineStatus();
  const [simulateOffline, setSimulateOffline] = useState(false);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('customers');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState<CustomerFilter>('all');

  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<MaintenanceLog | null>(null);

  const [lightboxPhoto, setLightboxPhoto] = useState<MaintenancePhoto | null>(null);
  const [technicianName, setTechnicianName] = useState('Service-Techniker');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const syncWithServer = useCallback(
    async (simOfflineFlag: boolean) => {
      setIsSyncing(true);
      const result = await performSync(simOfflineFlag);
      setCustomers(result.customers);
      setLogs(result.logs);
      setPendingCount(result.pendingCount);
      setLastSyncAt(result.lastSyncAt);
      setSyncError(result.ok ? null : result.errorMessage || null);
      setIsSyncing(false);
      return result;
    },
    []
  );

  // Initial load from IndexedDB + background sync
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [localCust, localLogs, ops, lastSync, storedTech] = await Promise.all([
          getAllCustomers(),
          getAllLogs(),
          getPendingSyncOps(),
          getMetaValue('lastSyncAt'),
          getMetaValue('technicianName'),
        ]);

        if (!active) return;
        setCustomers(localCust);
        setLogs(localLogs);
        setPendingCount(ops.length);
        setLastSyncAt(lastSync);
        if (storedTech) setTechnicianName(storedTech);
        if (localCust.length > 0 && window.innerWidth >= 1024) {
          setSelectedCustomerId((prev) => prev || localCust[0].id);
        }
      } catch {
        // Fallback cleanly if local storage is unavailable
      } finally {
        if (active) setIsLoading(false);
      }

      try {
        const res = await syncWithServer(false);
        if (!active) return;
        if (res.customers.length > 0 && window.innerWidth >= 1024) {
          setSelectedCustomerId((prev) => prev || res.customers[0].id);
        }
      } catch {
        // Keep local state if background sync fails
      }
    })();
    return () => {
      active = false;
    };
  }, [syncWithServer]);

  // Auto-sync when connectivity returns or simulation turns off
  useEffect(() => {
    if (isBrowserOnline && !simulateOffline) {
      syncWithServer(false);
    }
  }, [isBrowserOnline, simulateOffline, syncWithServer]);

  const urgentCustomers = useMemo(() => {
    return customers.filter((c) => {
      const st = getCustomerReminderStatus(c);
      return st.severity === 'overdue' || st.severity === 'due_today';
    });
  }, [customers]);

  const activeReminderCount = useMemo(() => {
    return customers.filter((c) => {
      const st = getCustomerReminderStatus(c);
      return (
        st.severity === 'overdue' ||
        st.severity === 'due_today' ||
        st.severity === 'upcoming'
      );
    }).length;
  }, [customers]);

  // Automatic Notification API trigger once per day when due items exist
  useEffect(() => {
    if (
      notificationPermission !== 'granted' ||
      urgentCustomers.length === 0 ||
      typeof window === 'undefined'
    ) {
      return;
    }
    const todayKey = `wp_notified_${getTodayISO()}`;
    if (localStorage.getItem(todayKey)) return;

    const first = urgentCustomers[0];
    const extra = urgentCustomers.length > 1 ? ` (+${urgentCustomers.length - 1} weitere)` : '';
    try {
      new Notification('WartungsProfi: Austausch fällig', {
        body: `${first.company || first.name}: ${
          first.replacementParts || 'Wartung & Prüfung fällig'
        }${extra}`,
        icon: '/pwa-192x192.png',
      });
      localStorage.setItem(todayKey, '1');
    } catch {
      // Notification constructor may be restricted in some environments
    }
  }, [notificationPermission, urgentCustomers]);

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotificationPermission(perm);
    if (perm === 'granted') {
      showToast('Erinnerungs-Benachrichtigungen aktiviert');
    }
  };

  const handleChangeTechnicianName = (name: string) => {
    setTechnicianName(name);
    setMetaValue('technicianName', name);
  };

  const refreshFromLocalAndSync = useCallback(async () => {
    const [localCust, localLogs, ops] = await Promise.all([
      getAllCustomers(),
      getAllLogs(),
      getPendingSyncOps(),
    ]);
    setCustomers(localCust);
    setLogs(localLogs);
    setPendingCount(ops.length);

    if (isBrowserOnline && !simulateOffline) {
      await syncWithServer(false);
    }
  }, [isBrowserOnline, simulateOffline, syncWithServer]);

  const handleSaveCustomer = async (customer: Customer) => {
    await saveCustomerLocal(customer);
    setSelectedCustomerId(customer.id);
    await refreshFromLocalAndSync();
    showToast(
      isBrowserOnline && !simulateOffline
        ? 'Kunde gespeichert & synchronisiert'
        : 'Kunde lokal (offline) gespeichert'
    );
  };

  const handleDeleteCustomer = async (customer: Customer) => {
    await deleteCustomerLocal(customer);
    if (selectedCustomerId === customer.id) {
      setSelectedCustomerId(null);
    }
    await refreshFromLocalAndSync();
    showToast('Kunde gelöscht');
  };

  const handleSaveLog = async (
    log: MaintenanceLog,
    customerReminderUpdate?: {
      needsReplacement: boolean;
      replacementParts: string;
      reminderDate: string | null;
      lastMaintenanceDate: string;
    }
  ) => {
    await saveLogLocal(log);
    if (customerReminderUpdate) {
      const target = customers.find((c) => c.id === log.customerId);
      if (target) {
        await saveCustomerLocal({
          ...target,
          needsReplacement: customerReminderUpdate.needsReplacement,
          replacementParts: customerReminderUpdate.replacementParts,
          reminderDate: customerReminderUpdate.reminderDate ?? target.reminderDate,
          lastMaintenanceDate: customerReminderUpdate.lastMaintenanceDate,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    await refreshFromLocalAndSync();
    showToast(
      isBrowserOnline && !simulateOffline
        ? 'Wartungsbericht gespeichert & synchronisiert'
        : 'Wartungsbericht lokal (offline) gespeichert'
    );
  };

  const handleDeleteLog = async (log: MaintenanceLog) => {
    await deleteLogLocal(log);
    await refreshFromLocalAndSync();
    showToast('Wartungsbericht gelöscht');
  };

  const handleExportPDF = async (customer: Customer, logsToExport: MaintenanceLog[]) => {
    const filename = await exportMaintenanceReportPDF(
      customer,
      logsToExport,
      technicianName
    );
    showToast(`PDF erstellt: ${filename}`);
  };

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (customerFilter === 'replacement') {
          const st = getCustomerReminderStatus(c);
          return (
            c.needsReplacement ||
            st.severity === 'overdue' ||
            st.severity === 'due_today'
          );
        }
        if (customerFilter === 'upcoming') {
          return Boolean(c.reminderDate);
        }
        return true;
      })
      .filter((c) => {
        if (!q) return true;
        return [
          c.name,
          c.company,
          c.equipmentName,
          c.serialNumber,
          c.address,
          c.replacementParts,
          c.notes,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const ra = getCustomerReminderStatus(a);
        const rb = getCustomerReminderStatus(b);
        const rank = { overdue: 0, due_today: 1, upcoming: 2, scheduled: 3, none: 4 };
        if (rank[ra.severity] !== rank[rb.severity]) {
          return rank[ra.severity] - rank[rb.severity];
        }
        return (a.company || a.name).localeCompare(b.company || b.name, 'de');
      });
  }, [customers, customerFilter, searchQuery]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const selectedCustomerLogs = useMemo(
    () => logs.filter((l) => l.customerId === selectedCustomerId),
    [logs, selectedCustomerId]
  );

  const effectiveOnline = isBrowserOnline && !simulateOffline;

  return (
    <div className="min-h-dvh bg-[#F4F6F8] text-slate-900">
      {/* Desktop 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 hidden border-b border-slate-200 bg-white/95 backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className="text-lg font-bold tracking-tight text-[#0F4C5C] whitespace-nowrap shrink-0"
          >
            WartungsProfi
          </button>

          {/* Zone 2: Navigation Links */}
          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              className={`relative py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'customers'
                  ? 'font-semibold text-slate-900'
                  : 'hover:text-slate-900'
              }`}
            >
              Kunden ({customers.length})
              {activeTab === 'customers' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F4C5C]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reminders')}
              className={`relative py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'reminders'
                  ? 'font-semibold text-slate-900'
                  : 'hover:text-slate-900'
              }`}
            >
              Erinnerungen{activeReminderCount > 0 ? ` (${activeReminderCount})` : ''}
              {activeTab === 'reminders' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F4C5C]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sync')}
              className={`relative py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'sync'
                  ? 'font-semibold text-slate-900'
                  : 'hover:text-slate-900'
              }`}
            >
              Sync &amp; Export{pendingCount > 0 ? ` (${pendingCount})` : ''}
              {activeTab === 'sync' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F4C5C]" />
              )}
            </button>
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingCustomer(null);
                setCustomerModalOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B3945] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Neuer Kunde</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (48px, within 15% sticky cap) */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md md:hidden pt-safe">
        <span className="text-base font-bold tracking-tight text-[#0F4C5C] truncate">
          WartungsProfi
        </span>
        <div className="flex items-center gap-2">
          {!effectiveOnline && (
            <button
              type="button"
              onClick={() => setActiveTab('sync')}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-amber-100 px-2.5 text-xs font-semibold text-amber-900"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span>Offline</span>
            </button>
          )}
          <PWAInstallButton variant="compact" />
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto max-w-7xl px-4 pt-4 pb-24 md:px-6 md:pt-6 md:pb-10">
        {/* Automatic Reminder Alert Banner */}
        {!bannerDismissed && urgentCustomers.length > 0 && activeTab !== 'reminders' && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-bold text-amber-950">
                  Automatische Wartungserinnerung: {urgentCustomers.length}{' '}
                  {urgentCustomers.length === 1 ? 'Kunde fällig' : 'Kunden fällig'}
                </p>
                <p className="mt-0.5 text-xs text-amber-900">
                  {urgentCustomers
                    .slice(0, 2)
                    .map((c) => `${c.company || c.name}${c.replacementParts ? ` (${c.replacementParts})` : ''}`)
                    .join(' · ')}
                  {urgentCustomers.length > 2 ? ` · +${urgentCustomers.length - 2} weitere` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('reminders')}
                className="min-h-[40px] rounded-xl bg-amber-800 px-3.5 text-xs font-semibold text-white hover:bg-amber-900 whitespace-nowrap"
              >
                Erinnerungen prüfen
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="min-h-[40px] rounded-xl px-3 text-xs font-medium text-amber-900 hover:bg-amber-200/60"
              >
                Ausblenden
              </button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Lade lokale Kundendaten...
          </div>
        ) : activeTab === 'reminders' ? (
          <RemindersView
            customers={customers}
            notificationPermission={notificationPermission}
            onRequestNotifications={handleRequestNotifications}
            onSelectCustomer={(id) => {
              setSelectedCustomerId(id);
              setActiveTab('customers');
            }}
            onUpdateCustomer={handleSaveCustomer}
          />
        ) : activeTab === 'sync' ? (
          <SyncAndExportView
            isBrowserOnline={isBrowserOnline}
            simulateOffline={simulateOffline}
            onToggleSimulateOffline={() => setSimulateOffline((v) => !v)}
            pendingCount={pendingCount}
            lastSyncAt={lastSyncAt}
            isSyncing={isSyncing}
            syncError={syncError}
            onSyncNow={() => syncWithServer(simulateOffline).then(() => undefined)}
            technicianName={technicianName}
            onChangeTechnicianName={handleChangeTechnicianName}
            notificationPermission={notificationPermission}
            onRequestNotifications={handleRequestNotifications}
            customers={customers}
            logs={logs}
          />
        ) : (
          /* Customers Master-Detail Workspace */
          <div className="lg:grid lg:grid-cols-[380px_1fr] lg:items-start lg:gap-6">
            {/* Customer List Column */}
            <section
              className={`space-y-4 ${
                selectedCustomer ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* Search & Segmented Filter */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Kunde, Anlage, Bauteil suchen..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: 'all', label: 'Alle' },
                      { id: 'replacement', label: 'Austausch' },
                      { id: 'upcoming', label: 'Mit Termin' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCustomerFilter(tab.id)}
                      className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        customerFilter === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Rows */}
              {filteredCustomers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <Users className="mx-auto h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    Keine passenden Kunden gefunden
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Legen Sie einen neuen Kunden an oder passen Sie den Filter an.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null);
                      setCustomerModalOpen(true);
                    }}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Kunde anlegen</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {filteredCustomers.map((customer) => {
                    const status = getCustomerReminderStatus(customer);
                    const isSelected = customer.id === selectedCustomerId;
                    const customerLogCount = logs.filter(
                      (l) => l.customerId === customer.id
                    ).length;

                    const isUrgent =
                      status.severity === 'overdue' ||
                      status.severity === 'due_today';

                    return (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => setSelectedCustomerId(customer.id)}
                        className={`flex min-h-[72px] w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#0F4C5C]/6'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                            isUrgent
                              ? 'bg-red-50 text-red-700'
                              : customer.needsReplacement
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-slate-100 text-[#0F4C5C]'
                          }`}
                        >
                          {isUrgent ? (
                            <AlertTriangle className="h-5 w-5" />
                          ) : customer.needsReplacement ? (
                            <Wrench className="h-5 w-5" />
                          ) : (
                            (customer.company || customer.name).slice(0, 2).toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-slate-900">
                              {customer.company || customer.name}
                            </span>
                            {customer.reminderDate && (
                              <span
                                className={`shrink-0 font-mono text-xs ${
                                  status.severity === 'overdue'
                                    ? 'font-semibold text-red-700'
                                    : status.severity === 'due_today' || status.severity === 'upcoming'
                                    ? 'font-semibold text-amber-800'
                                    : 'text-slate-500'
                                }`}
                              >
                                {formatGermanDate(customer.reminderDate)}
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 truncate text-xs text-slate-600">
                            {customer.equipmentName || customer.name}
                            {customerLogCount > 0
                              ? ` · ${customerLogCount} ${customerLogCount === 1 ? 'Bericht' : 'Berichte'}`
                              : ''}
                          </p>

                          {(customer.needsReplacement || isUrgent) && (
                            <p
                              className={`mt-1 truncate text-xs font-medium ${
                                isUrgent ? 'text-red-700' : 'text-amber-800'
                              }`}
                            >
                              {status.label}
                              {customer.replacementParts ? ` · ${customer.replacementParts}` : ''}
                            </p>
                          )}
                        </div>

                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 lg:hidden" />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Detail Column */}
            <section className={selectedCustomer ? 'block' : 'hidden lg:block'}>
              {selectedCustomer ? (
                <CustomerDetail
                  customer={selectedCustomer}
                  logs={selectedCustomerLogs}
                  technicianName={technicianName}
                  onBack={() => setSelectedCustomerId(null)}
                  onEditCustomer={(cust) => {
                    setEditingCustomer(cust);
                    setCustomerModalOpen(true);
                  }}
                  onDeleteCustomer={handleDeleteCustomer}
                  onUpdateCustomer={handleSaveCustomer}
                  onAddLog={() => {
                    setEditingLog(null);
                    setLogModalOpen(true);
                  }}
                  onEditLog={(log) => {
                    setEditingLog(log);
                    setLogModalOpen(true);
                  }}
                  onDeleteLog={handleDeleteLog}
                  onExportCustomerPDF={handleExportPDF}
                  onOpenPhoto={(photo) => setLightboxPhoto(photo)}
                />
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                  <Wrench className="mx-auto h-10 w-10 text-slate-300" />
                  <h2 className="mt-3 text-base font-bold text-slate-900">
                    Kunde auswählen
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Wählen Sie links einen Kunden aus oder legen Sie einen neuen Kunden an.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb-Zone Ergonomics, 60px + safe area) */}
      <nav
        aria-label="Mobile Hauptnavigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-15 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('customers');
              setSelectedCustomerId(null);
            }}
            className={`flex min-h-[44px] flex-col items-center justify-center ${
              activeTab === 'customers' ? 'text-[#0F4C5C]' : 'text-slate-500'
            }`}
          >
            <Users className="h-5 w-5" />
            <span className="mt-0.5 text-[11px] font-semibold tracking-tight">
              Kunden
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reminders')}
            className={`relative flex min-h-[44px] flex-col items-center justify-center ${
              activeTab === 'reminders' ? 'text-[#0F4C5C]' : 'text-slate-500'
            }`}
          >
            <div className="relative">
              <Bell className="h-5 w-5" />
              {activeReminderCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-600 px-1 font-mono text-[10px] font-bold text-white">
                  {activeReminderCount}
                </span>
              )}
            </div>
            <span className="mt-0.5 text-[11px] font-semibold tracking-tight">
              Termine
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCustomer(null);
              setCustomerModalOpen(true);
            }}
            className="flex min-h-[44px] flex-col items-center justify-center text-[#0F4C5C]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F4C5C] text-white">
              <Plus className="h-5 w-5" />
            </div>
            <span className="mt-0.5 text-[11px] font-semibold tracking-tight">
              Neu
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sync')}
            className={`relative flex min-h-[44px] flex-col items-center justify-center ${
              activeTab === 'sync' ? 'text-[#0F4C5C]' : 'text-slate-500'
            }`}
          >
            <div className="relative">
              <RefreshCw className={`h-5 w-5 ${isSyncing ? 'animate-spin' : ''}`} />
              {pendingCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F4C5C] px-1 font-mono text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              )}
            </div>
            <span className="mt-0.5 text-[11px] font-semibold tracking-tight">
              Sync
            </span>
          </button>
        </div>
      </nav>

      {/* Modals & Sheets */}
      <CustomerFormModal
        isOpen={customerModalOpen}
        initialCustomer={editingCustomer}
        onClose={() => setCustomerModalOpen(false)}
        onSave={handleSaveCustomer}
      />

      {selectedCustomer && (
        <MaintenanceFormModal
          isOpen={logModalOpen}
          customerId={selectedCustomer.id}
          customerLabel={selectedCustomer.company || selectedCustomer.name}
          technicianName={technicianName}
          initialLog={editingLog}
          onClose={() => setLogModalOpen(false)}
          onSave={handleSaveLog}
        />
      )}

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />

      {/* Non-intrusive confirmation toast */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg md:bottom-6">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
