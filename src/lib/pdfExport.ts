import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { jsPDF } from 'jspdf';
import type { Customer, MaintenanceLog } from '../types';
import { formatGermanDate, formatGermanDateTime } from './reminders';

function sanitizeFilePart(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 });
    img.onerror = () => resolve({ width: 800, height: 600 });
    img.src = dataUrl;
  });
}

export async function exportMaintenanceReportPDF(
  customer: Customer,
  logs: MaintenanceLog[],
  technicianName: string
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = margin;
    }
  };

  // Top Header Band
  doc.setFillColor(15, 76, 92); // #0F4C5C
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Wartungsprotokoll', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Erstellt am ${formatGermanDateTime(new Date().toISOString())}  ·  Techniker: ${technicianName || 'Service-Techniker'}`,
    margin,
    21
  );

  y = 38;

  // Customer & Equipment Block
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Kunden- & Anlagendaten', margin, y);
  y += 5;

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'FD');

  doc.setFontSize(9.5);
  const leftCol = margin + 4;
  const rightCol = margin + contentWidth / 2 + 2;

  doc.setFont('helvetica', 'bold');
  doc.text(customer.company || customer.name, leftCol, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Ansprechpartner: ${customer.name}`, leftCol, y + 13);
  doc.text(`Adresse: ${customer.address || '—'}`, leftCol, y + 19);
  doc.text(`Kontakt: ${[customer.phone, customer.email].filter(Boolean).join(' · ') || '—'}`, leftCol, y + 25);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(`Anlage: ${customer.equipmentName || '—'}`, rightCol, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Seriennummer: ${customer.serialNumber || '—'}`, rightCol, y + 13);
  doc.text(`Letzte Wartung: ${formatGermanDate(customer.lastMaintenanceDate)}`, rightCol, y + 19);
  doc.text(`Erinnerungsdatum: ${formatGermanDate(customer.reminderDate)}`, rightCol, y + 25);

  y += 42;

  // Replacement Reminder Callout
  if (customer.needsReplacement || customer.reminderDate) {
    ensureSpace(24);
    const isAlert = customer.needsReplacement;
    if (isAlert) {
      doc.setFillColor(254, 243, 199);
      doc.setDrawColor(217, 119, 6);
    } else {
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
    }

    const partsText = customer.replacementParts
      ? `Zu tauschende Teile: ${customer.replacementParts}`
      : 'Austausch bei nächster Wartung erforderlich.';
    const wrappedParts = doc.splitTextToSize(partsText, contentWidth - 8);
    const boxHeight = 14 + wrappedParts.length * 4.5;

    doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(isAlert ? 146 : 15, isAlert ? 64 : 23, isAlert ? 14 : 42);
    doc.text(
      isAlert
        ? `Austauschbedarf vorgemerkt · Erinnerungsdatum: ${formatGermanDate(customer.reminderDate)}`
        : `Nächster Wartungstermin: ${formatGermanDate(customer.reminderDate)}`,
      margin + 4,
      y + 7
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(wrappedParts, margin + 4, y + 13);
    y += boxHeight + 8;
  }

  // General Customer Notes
  if (customer.notes.trim()) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Kundenhinweise & Notizen', margin, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const noteLines = doc.splitTextToSize(customer.notes.trim(), contentWidth);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 4.5 + 6;
  }

  // Maintenance Logs
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Durchgeführte Wartungsarbeiten (${logs.length})`, margin, y);
  y += 6;

  if (logs.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Keine Wartungsberichte für diesen Export ausgewählt.', margin, y);
    y += 8;
  }

  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  for (const log of sortedLogs) {
    ensureSpace(32);

    // Log Divider Header
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 76, 92);
    doc.text(`${formatGermanDate(log.date)}  —  ${log.title}`, margin, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Techniker: ${log.technicianName || technicianName || 'Service-Techniker'}`, margin, y);
    y += 5;

    if (log.notes.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(log.notes.trim(), contentWidth);
      for (const line of lines) {
        ensureSpace(5);
        doc.text(line, margin, y);
        y += 4.5;
      }
      y += 2;
    }

    if (log.partsReplaced.trim()) {
      ensureSpace(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('Ausgetauschte Teile:', margin, y);
      doc.setFont('helvetica', 'normal');
      const partsWrapped = doc.splitTextToSize(log.partsReplaced.trim(), contentWidth - 36);
      doc.text(partsWrapped, margin + 35, y);
      y += Math.max(5, partsWrapped.length * 4.5) + 2;
    }

    if (log.needsFollowUpReplacement) {
      ensureSpace(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(180, 83, 9);
      const followText = `Folgeaustausch vorgemerkt: ${log.followUpParts || 'Siehe Notiz'} (Termin: ${formatGermanDate(log.nextReminderDate)})`;
      const followWrapped = doc.splitTextToSize(followText, contentWidth);
      doc.text(followWrapped, margin, y);
      y += followWrapped.length * 4.5 + 2;
    }

    // Embedded Photos (2 per row)
    if (log.photos && log.photos.length > 0) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(`Fotodokumentation (${log.photos.length}):`, margin, y);
      y += 4;

      const colGap = 6;
      const thumbMaxW = (contentWidth - colGap) / 2;
      const thumbMaxH = 54;

      for (let i = 0; i < log.photos.length; i += 2) {
        const pair = log.photos.slice(i, i + 2);
        ensureSpace(thumbMaxH + 12);

        const rowStartY = y;
        let maxUsedHeight = 0;

        for (let col = 0; col < pair.length; col++) {
          const photo = pair[col];
          const x = margin + col * (thumbMaxW + colGap);
          try {
            const dims = await getImageDimensions(photo.dataUrl);
            const ratio = Math.min(thumbMaxW / dims.width, thumbMaxH / dims.height);
            const drawW = dims.width * ratio;
            const drawH = dims.height * ratio;

            doc.setDrawColor(226, 232, 240);
            doc.rect(x, rowStartY, drawW, drawH);
            const format = photo.dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
            doc.addImage(photo.dataUrl, format, x, rowStartY, drawW, drawH);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(100, 116, 139);
            const captionText = doc.splitTextToSize(photo.caption || 'Foto', thumbMaxW)[0];
            doc.text(captionText, x, rowStartY + drawH + 4);
            maxUsedHeight = Math.max(maxUsedHeight, drawH + 9);
          } catch {
            // Skip unreadable image gracefully
          }
        }
        y = rowStartY + Math.max(maxUsedHeight, 12);
      }
    }

    y += 4;
  }

  // Page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `WartungsProfi · ${customer.company || customer.name}`,
      margin,
      pageHeight - 8
    );
    doc.text(
      `Seite ${p} von ${totalPages}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const filename = `Wartungsprotokoll_${sanitizeFilePart(customer.company || customer.name)}_${new Date().toISOString().slice(0, 10)}.pdf`;

  if (Capacitor.isNativePlatform()) {
    const dataUri = doc.output('datauristring');
    const base64Data = dataUri.split(',')[1] || '';
    const saved = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: `Wartungsprotokoll — ${customer.company || customer.name}`,
      url: saved.uri,
      dialogTitle: 'Wartungsprotokoll speichern oder teilen',
    });
    return filename;
  }

  doc.save(filename);
  return filename;
}
