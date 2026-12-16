import React from 'react';
import { Download, X } from 'lucide-react';
import type { MaintenancePhoto } from '../types';
import { formatGermanDateTime } from '../lib/reminders';

interface PhotoLightboxProps {
  photo: MaintenancePhoto | null;
  onClose: () => void;
}

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({ photo, onClose }) => {
  if (!photo) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = photo.dataUrl;
    a.download = `${(photo.caption || 'wartungsfoto').replace(/\s+/g, '_')}.jpg`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between px-4 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{photo.caption || 'Wartungsfoto'}</p>
          <p className="text-xs text-slate-400 tabular-nums">
            {formatGermanDateTime(photo.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Bild herunterladen"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <Download className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-4 overflow-hidden">
        <img
          src={photo.dataUrl}
          alt={photo.caption}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full rounded-lg object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    </div>
  );
};
