import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Customer } from '../types';
import { addDaysISO, formatGermanDate, getTodayISO } from './reminders';

export type AppNotificationStatus = 'granted' | 'denied' | 'default' | 'unsupported';

const ANDROID_CHANNEL_ID = 'wartungsprofi_reminders';

function hashToInt(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 900000) + 1000;
}

function mapCapacitorState(display: string | undefined): AppNotificationStatus {
  if (display === 'granted') return 'granted';
  if (display === 'denied') return 'denied';
  return 'default';
}

export async function getNotificationStatus(): Promise<AppNotificationStatus> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      return mapCapacitorState(res.display);
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as AppNotificationStatus;
}

export async function ensureAndroidChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return;
  }
  try {
    await LocalNotifications.createChannel({
      id: ANDROID_CHANNEL_ID,
      name: 'Wartungserinnerungen',
      description: 'Automatische Erinnerungen für Wartungstermine und Teileaustausch',
      importance: 4,
      visibility: 1,
    });
  } catch {
    // Channel creation can fail on older Android versions cleanly
  }
}

export async function requestNotificationPermission(): Promise<{
  status: AppNotificationStatus;
  reason?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidChannel();
      const res = await LocalNotifications.requestPermissions();
      const status = mapCapacitorState(res.display);
      return {
        status,
        reason:
          status === 'denied'
            ? 'Bitte aktivieren Sie Benachrichtigungen in den Android-App-Einstellungen.'
            : undefined,
      };
    } catch {
      return {
        status: 'unsupported',
        reason: 'Benachrichtigungen werden auf diesem Gerät nicht unterstützt.',
      };
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      status: 'unsupported',
      reason: 'Dieser Browser unterstützt keine Push-Benachrichtigungen.',
    };
  }

  // Cross-origin iframes (like embedded previews) block Notification.requestPermission()
  if (window.self !== window.top) {
    return {
      status: Notification.permission as AppNotificationStatus,
      reason:
        'In der eingebetteten Vorschau blockiert der Browser Push-Anfragen. Bitte öffnen Sie die App direkt im Handy-Browser oder als installierte Android-App.',
    };
  }

  try {
    const perm = await Notification.requestPermission();
    const status = perm as AppNotificationStatus;
    return {
      status,
      reason:
        status === 'denied'
          ? 'Benachrichtigungen wurden im Browser blockiert. Bitte in den Website-Einstellungen erlauben.'
          : undefined,
    };
  } catch {
    return {
      status: 'denied',
      reason: 'Berechtigung konnte im Browser nicht angefragt werden.',
    };
  }
}

async function showWebNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  // Android Chrome PWA requires ServiceWorkerRegistration.showNotification()
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
        });
        return true;
      }
    } catch {
      // Fallback below
    }
  }

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendTestNotification(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidChannel();
      const at = new Date(Date.now() + 2000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 999999,
            title: 'WartungsProfi Erinnerung aktiv',
            body: 'Push-Erinnerungen für anstehende Wartungen und Bauteilaustausch funktionieren.',
            channelId: ANDROID_CHANNEL_ID,
            schedule: { at },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  return showWebNotification(
    'WartungsProfi Erinnerung aktiv',
    'Push-Erinnerungen für anstehende Wartungen und Bauteilaustausch funktionieren.'
  );
}

export async function syncScheduledNotifications(
  customers: Customer[],
  urgentCustomers: Customer[]
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return;

      await ensureAndroidChannel();

      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }

      const now = Date.now();
      const notifications: Array<{
        id: number;
        title: string;
        body: string;
        channelId: string;
        schedule: { at: Date };
      }> = [];

      for (const customer of customers) {
        if (!customer.reminderDate) continue;
        const label = customer.company || customer.name;
        const parts = customer.replacementParts
          ? `Austausch: ${customer.replacementParts}`
          : customer.needsReplacement
          ? 'Bauteil-Austausch vorgemerkt'
          : 'Geplante Wartung fällig';

        // Schedule main due-date notification at 08:30 local time
        const [y, m, d] = customer.reminderDate.split('-').map(Number);
        const dueAt = new Date(y, m - 1, d, 8, 30, 0);
        if (dueAt.getTime() > now) {
          notifications.push({
            id: hashToInt(customer.id),
            title: `Wartung heute fällig: ${label}`,
            body: `${parts} (${customer.equipmentName || 'Anlage'})`,
            channelId: ANDROID_CHANNEL_ID,
            schedule: { at: dueAt },
          });
        }

        // Schedule lead-day advance reminder if configured
        const leadDays = customer.reminderLeadDays ?? 0;
        if (leadDays > 0) {
          const advanceDateStr = addDaysISO(customer.reminderDate, -leadDays);
          const [ay, am, ad] = advanceDateStr.split('-').map(Number);
          const advanceAt = new Date(ay, am - 1, ad, 8, 30, 0);
          if (advanceAt.getTime() > now) {
            notifications.push({
              id: hashToInt(customer.id) + 1,
              title: `Vorab-Erinnerung: ${label}`,
              body: `Am ${formatGermanDate(customer.reminderDate)}: ${parts}`,
              channelId: ANDROID_CHANNEL_ID,
              schedule: { at: advanceAt },
            });
          }
        }
      }

      if (notifications.length > 0) {
        await LocalNotifications.schedule({ notifications });
      }
    } catch {
      // Ignore scheduling failures gracefully
    }
    return;
  }

  // Web/PWA daily reminder for currently due/overdue items
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted' &&
    urgentCustomers.length > 0
  ) {
    const todayKey = `wp_notified_${getTodayISO()}`;
    if (localStorage.getItem(todayKey)) return;

    const first = urgentCustomers[0];
    const extra =
      urgentCustomers.length > 1 ? ` (+${urgentCustomers.length - 1} weitere)` : '';
    const sent = await showWebNotification(
      'WartungsProfi: Austausch fällig',
      `${first.company || first.name}: ${
        first.replacementParts || 'Wartung & Prüfung fällig'
      }${extra}`
    );
    if (sent) {
      localStorage.setItem(todayKey, '1');
    }
  }
}
