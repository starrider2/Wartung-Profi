import type { MaintenancePhoto } from '../types';

export async function compressImageFile(file: File, maxDimension = 1280, quality = 0.78): Promise<MaintenancePhoto> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Bild konnte nicht dekodiert werden'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });

  const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    dataUrl,
    caption: cleanName && !cleanName.toLowerCase().startsWith('img') && !cleanName.toLowerCase().startsWith('pxl')
      ? cleanName
      : 'Wartungsdokumentation',
    createdAt: new Date().toISOString(),
  };
}
