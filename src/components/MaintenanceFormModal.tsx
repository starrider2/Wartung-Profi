import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, Wrench, X } from 'lucide-react';
import type { MaintenanceLog, MaintenancePhoto } from '../types';
import { compressImageFile } from '../lib/imageUtils';
import { addDaysISO, getTodayISO } from '../lib/reminders';

interface MaintenanceFormModalProps {
  isOpen: boolean;
  customerId: string;
  customerLabel: string;
  technicianName: string;
  initialLog: MaintenanceLog | null;
  onClose: () => void;
  onSave: (
    log: MaintenanceLog,
    customerReminderUpdate?: {
      needsReplacement: boolean;
      replacementParts: string;
      reminderDate: string | null;
      lastMaintenanceDate: string;
    }
  ) => Promise<void>;
}

export const MaintenanceFormModal: React.FC<MaintenanceFormModalProps> = ({
  isOpen,
  customerId,
  customerLabel,
  technicianName,
  initialLog,
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState(getTodayISO());
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [photos, setPhotos] = useState<MaintenancePhoto[]>([]);
  const [needsFollowUp, setNeedsFollowUp] = useState(false);
  const [followUpParts, setFollowUpParts] = useState('');
  const [nextReminderDate, setNextReminderDate] = useState('');
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialLog) {
      setDate(initialLog.date);
      setTitle(initialLog.title);
      setNotes(initialLog.notes);
      setPartsReplaced(initialLog.partsReplaced);
      setPhotos(initialLog.photos || []);
      setNeedsFollowUp(initialLog.needsFollowUpReplacement);
      setFollowUpParts(initialLog.followUpParts);
      setNextReminderDate(initialLog.nextReminderDate || '');
    } else {
      setDate(getTodayISO());
      setTitle('Regelwartung');
      setNotes('');
      setPartsReplaced('');
      setPhotos([]);
      setNeedsFollowUp(false);
      setFollowUpParts('');
      setNextReminderDate('');
    }
  }, [isOpen, initialLog]);

  if (!isOpen) return null;

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessingImages(true);
    setError('');
    try {
      const processed: MaintenancePhoto[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const photo = await compressImageFile(file);
        processed.push(photo);
      }
      setPhotos((prev) => [...prev, ...processed]);
    } catch {
      setError('Ein Bild konnte nicht verarbeitet werden.');
    } finally {
      setIsProcessingImages(false);
    }
  };

  const updatePhotoCaption = (photoId: string, caption: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, caption } : p))
    );
  };

  const removePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Bitte geben Sie einen Titel für den Wartungsbericht ein.');
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const log: MaintenanceLog = {
        id: initialLog?.id || `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        customerId,
        date: date || getTodayISO(),
        title: title.trim(),
        notes: notes.trim(),
        partsReplaced: partsReplaced.trim(),
        needsFollowUpReplacement: needsFollowUp,
        followUpParts: followUpParts.trim(),
        nextReminderDate: nextReminderDate || null,
        photos,
        technicianName: initialLog?.technicianName || technicianName || 'Service-Techniker',
        createdAt: initialLog?.createdAt || now,
        updatedAt: now,
        deletedAt: null,
      };

      const updateCustomerReminder = !initialLog
        ? {
            needsReplacement: needsFollowUp,
            replacementParts: needsFollowUp ? followUpParts.trim() : '',
            reminderDate: nextReminderDate || null,
            lastMaintenanceDate: log.date,
          }
        : undefined;

      await onSave(log, updateCustomerReminder);
      onClose();
    } catch {
      setError('Wartungsbericht konnte nicht gespeichert werden.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-slate-900">
              {initialLog ? 'Wartungsbericht bearbeiten' : 'Neuer Wartungsbericht'}
            </h2>
            <p className="truncate text-xs text-slate-500">{customerLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tätigkeit / Titel *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Jahreswartung, Filterwechsel"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Datum
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Wartungsnotiz &amp; Befund
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Durchgeführte Prüfungen, Messwerte, Zustand der Anlage..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Heute ausgetauschte Teile
            </label>
            <input
              type="text"
              value={partsReplaced}
              onChange={(e) => setPartsReplaced(e.target.value)}
              placeholder="z. B. Keilriemen, Luftfilter F7"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          {/* Photo Documentation */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Fotodokumentation ({photos.length})
              </label>
              {isProcessingImages && (
                <span className="text-xs text-[#0F4C5C]">Bilder werden komprimiert...</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Camera className="h-4 w-4 text-[#0F4C5C]" />
                <span>Kamera</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                <ImagePlus className="h-4 w-4 text-[#0F4C5C]" />
                <span>Galerie wählen</span>
              </button>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="relative aspect-4/3 bg-slate-100">
                      <img
                        src={photo.dataUrl}
                        alt={photo.caption}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(photo.id)}
                        aria-label="Foto entfernen"
                        className="absolute right-2 top-2 flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-slate-950/70 text-white hover:bg-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="p-2">
                      <input
                        type="text"
                        value={photo.caption}
                        onChange={(e) => updatePhotoCaption(photo.id, e.target.value)}
                        placeholder="Bildbeschreibung..."
                        className="min-h-[36px] w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-800 focus:border-[#0F4C5C] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Follow-up replacement reminder */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C5C]" />
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    Austausch für nächste Wartung vormerken
                  </span>
                  <span className="block text-xs text-slate-500">
                    Erstellt automatisch eine Erinnerung beim Kunden
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={needsFollowUp}
                onClick={() => setNeedsFollowUp((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  needsFollowUp ? 'bg-[#0F4C5C]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    needsFollowUp ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {needsFollowUp && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Was muss beim nächsten Termin ausgetauscht werden?
                </label>
                <input
                  type="text"
                  value={followUpParts}
                  onChange={(e) => setFollowUpParts(e.target.value)}
                  placeholder="z. B. Drucksensor & Dichtung"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nächstes individuelles Erinnerungsdatum
              </label>
              <input
                type="date"
                value={nextReminderDate}
                onChange={(e) => setNextReminderDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  { label: '+3 Monate', days: 90 },
                  { label: '+6 Monate', days: 180 },
                  { label: '+1 Jahr', days: 365 },
                ].map((preset) => (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => setNextReminderDate(addDaysISO(date || getTodayISO(), preset.days))}
                    className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 -mx-5 border-t border-slate-200 bg-white px-5 py-3.5 flex items-center gap-3 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={isSaving || isProcessingImages}
              className="min-h-[44px] flex-1 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3945] disabled:opacity-60"
            >
              {isSaving ? 'Speichern...' : 'Bericht speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
