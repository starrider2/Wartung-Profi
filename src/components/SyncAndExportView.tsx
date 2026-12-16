import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Bell,
  CheckCircle2,
  CloudOff,
  Download,
  Globe,
  RefreshCw,
  Smartphone,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { Customer, MaintenanceLog } from '../types';
import type { AppNotificationStatus } from '../lib/notifications';
import { formatGermanDateTime } from '../lib/reminders';
import { getSyncServerUrl, setSyncServerUrl } from '../lib/sync';
import { PWAInstallButton } from './PWAInstallButton';

interface SyncAndExportViewProps {
  isBrowserOnline: boolean;
  simulateOffline: boolean;
  onToggleSimulateOffline: () => void;
  pendingCount: number;
  lastSyncAt: string | null;
  isSyncing: boolean;
  syncError: string | null;
  onSyncNow: () => Promise<void>;
  technicianName: string;
  onChangeTechnicianName: (name: string) => void;
  notificationPermission: AppNotificationStatus;
  onRequestNotifications: () => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  customers: Customer[];
  logs: MaintenanceLog[];
}

export const SyncAndExportView: React.FC<SyncAndExportViewProps> = ({
  isBrowserOnline,
  simulateOffline,
  onToggleSimulateOffline,
  pendingCount,
  lastSyncAt,
  isSyncing,
  syncError,
  onSyncNow,
  technicianName,
  onChangeTechnicianName,
  notificationPermission,
  onRequestNotifications,
  onSendTestNotification,
  customers,
  logs,
}) => {
  const isNative = Capacitor.isNativePlatform();
  const [serverUrlDraft, setServerUrlDraft] = useState(() => getSyncServerUrl());
  const [serverSavedMsg, setServerSavedMsg] = useState(false);

  const effectiveOnline = isBrowserOnline && !simulateOffline;
  const canSyncRemote = !isNative || Boolean(getSyncServerUrl());

  const handleSaveServerUrl = () => {
    setSyncServerUrl(serverUrlDraft);
    setServerSavedMsg(true);
    setTimeout(() => setServerSavedMsg(false), 2000);
  };

  const handleExportBackupJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'WartungsProfi',
      customers,
      logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wartungsprofi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Offline-Synchronisation &amp; Android-App
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Alle Kunden, Notizen und Bilder werden lokal auf dem Gerät gespeichert und auf Wunsch mit einem Server abgeglichen.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Sync Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  effectiveOnline
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {effectiveOnline ? (
                  <Wifi className="h-5 w-5" />
                ) : (
                  <WifiOff className="h-5 w-5" />
                )}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {effectiveOnline
                    ? canSyncRemote
                      ? 'Online & bereit'
                      : 'Lokal auf Gerät aktiv'
                    : 'Offline-Modus aktiv'}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  Letzte Synchronisation: {formatGermanDateTime(lastSyncAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing || !effectiveOnline || !canSyncRemote}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3945] disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Synchronisiere...' : 'Jetzt syncen'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="block text-xs text-slate-500">Ausstehende Änderungen</span>
              <span className="mt-1 block font-mono text-2xl font-bold text-slate-900">
                {pendingCount}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="block text-xs text-slate-500">Lokal gespeicherte Berichte</span>
              <span className="mt-1 block font-mono text-2xl font-bold text-slate-900">
                {logs.length}
              </span>
            </div>
          </div>

          {syncError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
              {syncError}
            </div>
          )}

          {isNative && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Globe className="h-4 w-4 text-[#0F4C5C]" />
                  <span>Optional: Server-URL für Team-Sync</span>
                </label>
                {serverSavedMsg && (
                  <span className="text-xs font-medium text-emerald-700">Gespeichert</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={serverUrlDraft}
                  onChange={(e) => setServerUrlDraft(e.target.value)}
                  placeholder="https://ihre-app-url.run.app"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveServerUrl}
                  className="min-h-[44px] shrink-0 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  Übernehmen
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Leer lassen, um die App rein lokal auf diesem Android-Gerät zu verwenden.
              </p>
            </div>
          )}

          {/* Offline simulation switch for field testing */}
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-start gap-2.5">
              <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <div>
                <span className="block text-sm font-semibold text-slate-900">
                  Offline-Modus testen
                </span>
                <span className="block text-xs text-slate-500">
                  Speichert Änderungen nur in IndexedDB und synchronisiert beim Deaktivieren
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={simulateOffline}
              onClick={onToggleSimulateOffline}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                simulateOffline ? 'bg-amber-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  simulateOffline ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Android App & Technician Profile Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#0F4C5C]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isNative ? 'Native Android-App' : 'Android-Installation'}
              </h2>
              <p className="text-xs text-slate-500">
                Läuft eigenständig ohne Browserleiste und funktioniert im Keller ohne Netz.
              </p>
            </div>
          </div>

          <PWAInstallButton variant="full" />

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <UserCheck className="h-4 w-4 text-[#0F4C5C]" />
              <span>Name des Technikers (für PDF-Protokolle)</span>
            </label>
            <input
              type="text"
              value={technicianName}
              onChange={(e) => onChangeTechnicianName(e.target.value)}
              placeholder="z. B. Max Mustermann"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Bell className="h-4 w-4 text-slate-500" />
                <span>Push-Erinnerungen</span>
              </div>
              {notificationPermission === 'granted' ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Aktiviert
                  </span>
                  <button
                    type="button"
                    onClick={onSendTestNotification}
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Test senden
                  </button>
                </div>
              ) : notificationPermission === 'denied' ? (
                <span className="text-xs font-medium text-amber-800">
                  Blockiert (in {isNative ? 'Android-App-' : 'Browser-'}Einstellungen freigeben)
                </span>
              ) : notificationPermission === 'unsupported' ? (
                <span className="text-xs text-slate-500">Auf diesem Gerät nicht verfügbar</span>
              ) : (
                <button
                  type="button"
                  onClick={onRequestNotifications}
                  className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Berechtigung erteilen
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleExportBackupJSON}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Download className="h-4 w-4 text-[#0F4C5C]" />
              <span>Komplettes Daten-Backup (.json) sichern</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
