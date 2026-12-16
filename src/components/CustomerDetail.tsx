import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  FileDown,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { Customer, MaintenanceLog, MaintenancePhoto } from '../types';
import {
  addDaysISO,
  formatGermanDate,
  getCustomerReminderStatus,
  getTodayISO,
} from '../lib/reminders';

interface CustomerDetailProps {
  customer: Customer;
  logs: MaintenanceLog[];
  technicianName: string;
  onBack: () => void;
  onEditCustomer: (customer: Customer) => void;
  onDeleteCustomer: (customer: Customer) => Promise<void>;
  onUpdateCustomer: (customer: Customer) => Promise<void>;
  onAddLog: () => void;
  onEditLog: (log: MaintenanceLog) => void;
  onDeleteLog: (log: MaintenanceLog) => Promise<void>;
  onExportCustomerPDF: (customer: Customer, logsToExport: MaintenanceLog[]) => Promise<void>;
  onOpenPhoto: (photo: MaintenancePhoto) => void;
}

export const CustomerDetail: React.FC<CustomerDetailProps> = ({
  customer,
  logs,
  onBack,
  onEditCustomer,
  onDeleteCustomer,
  onUpdateCustomer,
  onAddLog,
  onEditLog,
  onDeleteLog,
  onExportCustomerPDF,
  onOpenPhoto,
}) => {
  const [noteDraft, setNoteDraft] = useState(customer.notes);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  const [partsDraft, setPartsDraft] = useState(customer.replacementParts);
  const [reminderDateDraft, setReminderDateDraft] = useState(customer.reminderDate || '');
  const [confirmDeleteCustomer, setConfirmDeleteCustomer] = useState(false);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    setNoteDraft(customer.notes);
    setPartsDraft(customer.replacementParts);
    setReminderDateDraft(customer.reminderDate || '');
    setConfirmDeleteCustomer(false);
    setConfirmDeleteLogId(null);
    setNoteSavedFeedback(false);
  }, [customer]);

  const reminderStatus = getCustomerReminderStatus(customer);
  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  const handleSaveNote = async () => {
    setIsSavingNote(true);
    try {
      await onUpdateCustomer({
        ...customer,
        notes: noteDraft.trim(),
        updatedAt: new Date().toISOString(),
      });
      setNoteSavedFeedback(true);
      setTimeout(() => setNoteSavedFeedback(false), 2000);
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleToggleReplacement = async () => {
    const nextNeeds = !customer.needsReplacement;
    await onUpdateCustomer({
      ...customer,
      needsReplacement: nextNeeds,
      replacementParts: partsDraft.trim(),
      reminderDate: reminderDateDraft || null,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleReminderFieldSave = async (nextDate: string, nextParts: string) => {
    await onUpdateCustomer({
      ...customer,
      reminderDate: nextDate || null,
      replacementParts: nextParts.trim(),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMarkReplacementDone = async () => {
    const today = getTodayISO();
    const nextDefault = addDaysISO(today, 180);
    setPartsDraft('');
    setReminderDateDraft(nextDefault);
    await onUpdateCustomer({
      ...customer,
      needsReplacement: false,
      replacementParts: '',
      lastMaintenanceDate: today,
      reminderDate: nextDefault,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExportAll = async () => {
    setIsExporting(true);
    try {
      await onExportCustomerPDF(customer, sortedLogs);
    } finally {
      setIsExporting(false);
    }
  };

  const statusTone =
    reminderStatus.severity === 'overdue'
      ? 'border-red-300 bg-red-50/70 text-red-900'
      : reminderStatus.severity === 'due_today' || reminderStatus.severity === 'upcoming'
      ? 'border-amber-300 bg-amber-50/70 text-amber-900'
      : 'border-slate-200 bg-white text-slate-900';

  return (
    <div className="space-y-6 pb-8">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-700 hover:bg-slate-200/60 lg:hidden"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Alle Kunden</span>
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            disabled={isExporting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
          >
            <FileDown className="h-4 w-4 text-[#0F4C5C]" />
            <span>{isExporting ? 'Erstelle PDF...' : 'PDF-Protokoll'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEditCustomer(customer)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Edit3 className="h-4 w-4 text-slate-600" />
            <span>Bearbeiten</span>
          </button>

          {!confirmDeleteCustomer ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteCustomer(true)}
              aria-label="Kunde löschen"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5">
              <span className="text-xs font-semibold text-red-800">Wirklich löschen?</span>
              <button
                type="button"
                onClick={() => onDeleteCustomer(customer)}
                className="min-h-[34px] rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
              >
                Löschen
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteCustomer(false)}
                className="min-h-[34px] rounded-lg bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Nein
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Customer Identity Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {customer.company || customer.name}
        </h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
          {customer.company && <span>{customer.name}</span>}
          {customer.company && customer.equipmentName && <span aria-hidden="true">·</span>}
          {customer.equipmentName && <span className="font-medium text-slate-800">{customer.equipmentName}</span>}
          {customer.serialNumber && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-slate-500">SN {customer.serialNumber}</span>
            </>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 text-sm text-slate-700 sm:grid-cols-2">
          {customer.phone && (
            <a
              href={`tel:${customer.phone}`}
              className="inline-flex items-center gap-2 hover:text-[#0F4C5C]"
            >
              <Phone className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="tabular-nums">{customer.phone}</span>
            </a>
          )}
          {customer.email && (
            <a
              href={`mailto:${customer.email}`}
              className="inline-flex items-center gap-2 truncate hover:text-[#0F4C5C]"
            >
              <Mail className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate">{customer.email}</span>
            </a>
          )}
          {customer.address && (
            <div className="inline-flex items-center gap-2 sm:col-span-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <span>{customer.address}</span>
            </div>
          )}
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 sm:col-span-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              Letzte Wartung: <strong className="font-mono font-medium text-slate-700">{formatGermanDate(customer.lastMaintenanceDate)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Individual Reminder & Replacement Section */}
      <div className={`rounded-2xl border p-5 space-y-4 ${statusTone}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {reminderStatus.severity === 'overdue' || reminderStatus.severity === 'due_today' ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-[#0F4C5C]" />
            )}
            <div>
              <h2 className="text-base font-bold">
                Wartungserinnerung &amp; Teileaustausch
              </h2>
              <p className="mt-0.5 text-sm font-medium">
                {reminderStatus.label}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleReplacement}
            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              customer.needsReplacement
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            {customer.needsReplacement ? 'Austausch aktiv' : 'Austausch vormerken'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold opacity-80">
              <Calendar className="h-3.5 w-3.5" />
              <span>Individuelles Erinnerungsdatum</span>
            </label>
            <input
              type="date"
              value={reminderDateDraft}
              onChange={(e) => {
                const next = e.target.value;
                setReminderDateDraft(next);
                handleReminderFieldSave(next, partsDraft);
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold opacity-80">
              Auszutauschende Bauteile
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={partsDraft}
                onChange={(e) => setPartsDraft(e.target.value)}
                onBlur={() => {
                  if (partsDraft.trim() !== customer.replacementParts) {
                    handleReminderFieldSave(reminderDateDraft, partsDraft);
                  }
                }}
                placeholder="z. B. Filter, Dichtung..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
              />
              {partsDraft.trim() !== customer.replacementParts && (
                <button
                  type="button"
                  onClick={() => handleReminderFieldSave(reminderDateDraft, partsDraft)}
                  className="min-h-[44px] shrink-0 rounded-xl bg-[#0F4C5C] px-3 text-xs font-semibold text-white"
                >
                  OK
                </button>
              )}
            </div>
          </div>
        </div>

        {customer.needsReplacement && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-3">
            <span className="text-xs opacity-80">
              Sobald das Teil getauscht wurde, Erinnerung abschließen und Folgetermin in 6 Monaten planen:
            </span>
            <button
              type="button"
              onClick={handleMarkReplacementDone}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Austausch erledigt</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Customer Notes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Kundennotiz</h2>
          {noteSavedFeedback && (
            <span className="text-xs font-medium text-emerald-700">Gespeichert</span>
          )}
        </div>
        <textarea
          rows={3}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="Notiz zum Kunden, zur Anlage oder für den nächsten Termin hinzufügen..."
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
        />
        {noteDraft.trim() !== customer.notes && (
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={handleSaveNote}
              disabled={isSavingNote}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F4C5C] px-4 text-xs font-semibold text-white hover:bg-[#0B3945]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSavingNote ? 'Speichern...' : 'Notiz speichern'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Maintenance Reports & Photos */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Wartungsberichte &amp; Fotos ({sortedLogs.length})
            </h2>
            <p className="text-xs text-slate-500">
              Chronologische Dokumentation mit angehängten Bildern
            </p>
          </div>
          <button
            type="button"
            onClick={onAddLog}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3945] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Wartung &amp; Foto</span>
          </button>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Camera className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              Noch keine Wartungsberichte vorhanden
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Fügen Sie Notizen und Fotos hinzu, um ein Wartungsprotokoll als PDF zu exportieren.
            </p>
            <button
              type="button"
              onClick={onAddLog}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3945]"
            >
              <Plus className="h-4 w-4" />
              <span>Ersten Bericht erstellen</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedLogs.map((log) => (
              <article
                key={log.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">
                        {formatGermanDate(log.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{log.technicianName || 'Service-Techniker'}</span>
                      {log.photos.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{log.photos.length} {log.photos.length === 1 ? 'Foto' : 'Fotos'}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {log.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onExportCustomerPDF(customer, [log])}
                      title="Dieses Protokoll als PDF exportieren"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <FileDown className="h-3.5 w-3.5 text-[#0F4C5C]" />
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditLog(log)}
                      aria-label="Bericht bearbeiten"
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteLogId !== log.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLogId(log.id)}
                        aria-label="Bericht löschen"
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteLog(log);
                          setConfirmDeleteLogId(null);
                        }}
                        className="min-h-[38px] rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Löschen
                      </button>
                    )}
                  </div>
                </div>

                {log.notes && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {log.notes}
                  </p>
                )}

                {log.partsReplaced && (
                  <p className="text-xs text-slate-600">
                    <strong className="font-semibold text-slate-800">Ausgetauschte Teile:</strong>{' '}
                    {log.partsReplaced}
                  </p>
                )}

                {log.needsFollowUpReplacement && (
                  <p className="text-xs font-medium text-amber-800">
                    Folgeaustausch vorgemerkt: {log.followUpParts || 'Siehe Bericht'}
                    {log.nextReminderDate ? ` · Termin ${formatGermanDate(log.nextReminderDate)}` : ''}
                  </p>
                )}

                {log.photos && log.photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-3">
                    {log.photos.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => onOpenPhoto(photo)}
                        className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus-visible:outline-2 focus-visible:outline-[#0F4C5C]"
                      >
                        <div className="aspect-4/3 overflow-hidden">
                          <img
                            src={photo.dataUrl}
                            alt={photo.caption}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </div>
                        <div className="bg-white px-2.5 py-1.5">
                          <p className="truncate text-xs text-slate-600">
                            {photo.caption || 'Foto'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
