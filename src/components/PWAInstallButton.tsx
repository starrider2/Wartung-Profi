import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (Capacitor.isNativePlatform()) {
    if (variant === 'full') {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">
          Sie nutzen WartungsProfi als eigenständige Android-App. Alle Daten werden direkt lokal auf Ihrem Gerät gespeichert.
        </div>
      );
    }
    return null;
  }

  if (isInstalled) {
    if (variant === 'full') {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">
          Die App läuft bereits im installierten Vollbild-Modus.
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'full'
            ? 'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3945] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C5C] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C5C] whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4" />
        <span>App installieren</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          variant === 'full'
            ? 'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C5C] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C5C] whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="h-4 w-4 text-[#0F4C5C]" />
        <span>Android / Handy-App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {isIOS ? 'Auf iPhone / iPad installieren' : 'Auf Android installieren'}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Nutzen Sie WartungsProfi wie eine native App mit Offline-Zugriff direkt vom Startbildschirm.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Schließen"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                <li>1. Tippen Sie unten in Safari auf das <strong>Teilen-Symbol</strong>.</li>
                <li>2. Wählen Sie <strong>Zum Home-Bildschirm</strong>.</li>
                <li>3. Tippen Sie oben rechts auf <strong>Hinzufügen</strong>.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                <li>1. Öffnen Sie diese Seite in <strong>Google Chrome</strong> auf Ihrem Android-Gerät.</li>
                <li>2. Tippen Sie oben rechts auf das <strong>Dreipunkt-Menü (⋮)</strong>.</li>
                <li>3. Wählen Sie <strong>App installieren</strong> oder <strong>Zum Startbildschirm hinzufügen</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3945]"
            >
              Verstanden
            </button>
          </div>
        </div>
      )}
    </>
  );
};
