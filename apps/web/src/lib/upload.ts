import {
  type PresignInput,
  type PresignResult,
  UPLOAD_CONTENT_TYPES,
  UPLOAD_MAX_BYTES,
} from '@gastro/shared';
import { api } from './api-client';

/** Valida el archivo antes de pedir la URL: los errores de tipo y tamaño se avisan al instante. */
export function checkImage(file: File): string | null {
  if (!(UPLOAD_CONTENT_TYPES as readonly string[]).includes(file.type)) {
    return 'Usá una imagen JPG, PNG o WebP.';
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    const mb = (file.size / 1024 / 1024).toLocaleString('es-AR', { maximumFractionDigits: 1 });
    return `Pesa ${mb} MB. El máximo es 5 MB.`;
  }
  return null;
}

/** PUT directo a R2 con XHR para poder mostrar el progreso. */
function put(url: string, file: File, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error('No pudimos subir la imagen.'));
    xhr.onerror = () => reject(new Error('No pudimos subir la imagen.'));
    xhr.send(file);
  });
}

/** Pide la URL prefirmada, sube el archivo y devuelve la URL pública final. */
export async function uploadImage(
  file: File,
  target: Pick<PresignInput, 'kind' | 'entityId'>,
  onProgress: (pct: number) => void,
): Promise<string> {
  const presign = await api<PresignResult>('/uploads/presign', {
    method: 'POST',
    body: { ...target, contentType: file.type, size: file.size },
  });
  await put(presign.uploadUrl, file, onProgress);
  return presign.publicUrl;
}

/** Borra del bucket una imagen que dejó de usarse. Es de mejor esfuerzo: si falla, queda huérfana. */
export async function deleteImage(publicUrl: string): Promise<void> {
  const base = process.env.NEXT_PUBLIC_ASSETS_URL?.replace(/\/+$/, '');
  if (!base || !publicUrl.startsWith(`${base}/`)) return;
  try {
    await api<void>('/uploads', {
      method: 'DELETE',
      body: { key: publicUrl.slice(base.length + 1) },
    });
  } catch {
    // Una imagen huérfana no rompe nada.
  }
}
