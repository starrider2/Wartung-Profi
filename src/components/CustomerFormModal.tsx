import React, { useEffect, useState } from 'react';
import { Bell, Calendar, Wrench, X } from 'lucide-react';
import type { Customer } from '../types';
import { addDaysISO, getTodayISO } from '../lib/reminders';

interface CustomerFormModalProps {
  isOpen: boolean;
  initialCustomer: Customer | null;
  onClose: () => void;
  onSave: (customer: Customer) => Promise<void>;
}

export const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  isOpen,
  initialCustomer,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [equipmentName, setEquipmentName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [needsReplacement, setNeedsReplacement] = useState(false);
  const [replacementParts, setReplacementParts] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderLeadDays, setReminderLeadDays] = useState(3);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialCustomer) {
      setName(initialCustomer.name);
      setCompany(initialCustomer.company);
      setPhone(initialCustomer.phone);
      setEmail(initialCustomer.email);
      setAddress(initialCustomer.address);
      setEquipmentName(initialCustomer.equipmentName);
      setSerialNumber(initialCustomer.serialNumber);
      setNotes(initialCustomer.notes);
      setNeedsReplacement(initialCustomer.needsReplacement);
      setReplacementParts(initialCustomer.replacementParts);
      setReminderDate(initialCustomer.reminderDate || '');
      setReminderLeadDays(initialCustomer.reminderLeadDays ?? 3);
    } else {
      setName('');
      setCompany('');
      setPhone('');
      setEmail('');
      setAddress('');
      setEquipmentName('');
      setSerialNumber('');
      setNotes('');
      setNeedsReplacement(false);
      setReplacementParts('');
      setReminderDate('');
      setReminderLeadDays(3);
    }
  }, [isOpen, initialCustomer]);

  if (!isOpen) return null;

  const applyDatePreset = (days: number) => {
    setReminderDate(addDaysISO(getTodayISO(), days));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !company.trim()) {
      setError('Bitte geben Sie mindestens einen Namen oder Firmennamen ein.');
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const customer: Customer = {
        id: initialCustomer?.id || `cust-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim() || company.trim(),
        company: company.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        equipmentName: equipmentName.trim(),
        serialNumber: serialNumber.trim(),
        notes: notes.trim(),
        needsReplacement,
        replacementParts: replacementParts.trim(),
        reminderDate: reminderDate || null,
        reminderLeadDays,
        lastMaintenanceDate: initialCustomer?.lastMaintenanceDate || null,
        createdAt: initialCustomer?.createdAt || now,
        updatedAt: now,
        deletedAt: null,
      };
      await onSave(customer);
      onClose();
    } catch {
      setError('Speichern fehlgeschlagen. Bitte erneut versuchen.');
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
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialCustomer ? 'Kunde bearbeiten' : 'Neuen Kunden anlegen'}
            </h2>
            <p className="text-xs text-slate-500">
              Stammdaten, Anlage und individuelles Erinnerungsdatum
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Ansprechpartner / Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="z. B. Markus Becker"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Firma / Betrieb
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="z. B. Bäckerei Becker GmbH"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Telefon
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+49 171 ..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                E-Mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kontakt@firma.de"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Adresse / Einsatzort
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Straße, PLZ, Ort"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Anlage / Gerät
              </label>
              <input
                type="text"
                value={equipmentName}
                onChange={(e) => setEquipmentName(e.target.value)}
                placeholder="z. B. Wärmepumpe Vitocal 200"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Seriennummer
              </label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="z. B. SN-8824-AX"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Kundennotiz
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Besonderheiten zur Anlage, Zugangshinweise, Absprachen..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C5C]" />
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    Bauteil zur nächsten Wartung austauschen
                  </span>
                  <span className="block text-xs text-slate-500">
                    Aktiviert eine automatische Erinnerung vor und am Stichtag
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={needsReplacement}
                onClick={() => setNeedsReplacement((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  needsReplacement ? 'bg-[#0F4C5C]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    needsReplacement ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {needsReplacement && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Welche Teile müssen ausgetauscht werden?
                </label>
                <input
                  type="text"
                  value={replacementParts}
                  onChange={(e) => setReplacementParts(e.target.value)}
                  placeholder="z. B. Filterpatrone F7, Dichtungssatz"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  <span>Individuelles Erinnerungsdatum</span>
                </label>
                <input
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Bell className="h-3.5 w-3.5 text-slate-500" />
                  <span>Vorwarnzeit</span>
                </label>
                <select
                  value={reminderLeadDays}
                  onChange={(e) => setReminderLeadDays(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0F4C5C] focus:outline-none"
                >
                  <option value={0}>Am Stichtag erinnern</option>
                  <option value={3}>3 Tage vorher erinnern</option>
                  <option value={7}>7 Tage vorher erinnern</option>
                  <option value={14}>14 Tage vorher erinnern</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: '+1 Monat', days: 30 },
                { label: '+3 Monate', days: 90 },
                { label: '+6 Monate', days: 180 },
                { label: '+1 Jahr', days: 365 },
              ].map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => applyDatePreset(preset.days)}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
              {reminderDate && (
                <button
                  type="button"
                  onClick={() => setReminderDate('')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-500 hover:bg-slate-100 whitespace-nowrap"
                >
                  Datum löschen
                </button>
              )}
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
              disabled={isSaving}
              className="min-h-[44px] flex-1 rounded-xl bg-[#0F4C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B3945] disabled:opacity-60"
            >
              {isSaving ? 'Speichern...' : 'Kunde speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
