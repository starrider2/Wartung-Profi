import { Capacitor } from '@capacitor/core';
import type { Customer, MaintenanceLog, SyncResponse } from '../types';
import {
  applyServerSnapshot,
  getAllCustomers,
  getAllLogs,
  getMetaValue,
  getPendingSyncOps,
} from './db';

const SYNC_SERVER_URL_KEY = 'wp_sync_server_url';

export function getSyncServerUrl(): string {
  if (typeof window === 'undefined') return '';
  return (localStorage.getItem(SYNC_SERVER_URL_KEY) || '').trim();
}

export function setSyncServerUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const normalized = url.trim().replace(/\/+$/, '');
  if (normalized) {
    localStorage.setItem(SYNC_SERVER_URL_KEY, normalized);
  } else {
    localStorage.removeItem(SYNC_SERVER_URL_KEY);
  }
}

export interface SyncResult {
  ok: boolean;
  customers: Customer[];
  logs: MaintenanceLog[];
  pendingCount: number;
  lastSyncAt: string | null;
  errorMessage?: string;
}

export async function performSync(simulateOffline = false): Promise<SyncResult> {
  const localCustomers = await getAllCustomers();
  const localLogs = await getAllLogs();
  const pendingOps = await getPendingSyncOps();
  const prevSync = await getMetaValue('lastSyncAt');

  const customServerUrl = getSyncServerUrl();
  const isNative = Capacitor.isNativePlatform();

  // In standalone Android APK without a configured remote sync server, stay cleanly offline-first
  if (isNative && !customServerUrl) {
    return {
      ok: true,
      customers: localCustomers,
      logs: localLogs,
      pendingCount: pendingOps.length,
      lastSyncAt: prevSync,
    };
  }

  if (simulateOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return {
      ok: false,
      customers: localCustomers,
      logs: localLogs,
      pendingCount: pendingOps.length,
      lastSyncAt: prevSync,
      errorMessage: 'Offline-Modus aktiv — Änderungen werden lokal gespeichert.',
    };
  }

  const endpoint = customServerUrl ? `${customServerUrl}/api/sync` : '/api/sync';

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operations: pendingOps }),
    });

    if (!response.ok) {
      throw new Error(`Serverfehler (${response.status})`);
    }

    const data = (await response.json()) as SyncResponse;
    await applyServerSnapshot(
      data.customers,
      data.logs,
      data.syncedIds,
      data.serverTime
    );

    const updatedCustomers = await getAllCustomers();
    const updatedLogs = await getAllLogs();
    const remainingOps = await getPendingSyncOps();

    return {
      ok: true,
      customers: updatedCustomers,
      logs: updatedLogs,
      pendingCount: remainingOps.length,
      lastSyncAt: data.serverTime,
    };
  } catch (err) {
    return {
      ok: false,
      customers: localCustomers,
      logs: localLogs,
      pendingCount: pendingOps.length,
      lastSyncAt: prevSync,
      errorMessage:
        err instanceof Error ? err.message : 'Synchronisation fehlgeschlagen',
    };
  }
}
