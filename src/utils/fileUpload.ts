export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_INPUT_BYTES = 25 * 1024 * 1024;
const IMAGE_OPTIMIZE_THRESHOLD_BYTES = 1.2 * 1024 * 1024;
const MAX_SAFE_IMAGE_UPLOAD_BYTES = 2.5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 2000;

export const ACCEPTED_UPLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
]);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getExtensionAccepted(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return (
    lower.endsWith('.pdf') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp')
  );
}

export function isPdfFile(file: File): boolean {
  return file.type.toLowerCase() === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export function isImageFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (mime.startsWith('image/')) return true;
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp')
  );
}

export function getFriendlyFormat(file: File): string {
  if (isPdfFile(file)) return 'PDF';
  if (file.type.toLowerCase() === 'image/png' || file.name.toLowerCase().endsWith('.png')) return 'PNG';
  if (file.type.toLowerCase() === 'image/webp' || file.name.toLowerCase().endsWith('.webp')) return 'WEBP';
  return 'JPG';
}

export type UploadValidationErrorKey = 'errUnsupportedType' | 'errEmptyFile' | 'errFileTooLarge';

export function validateMedicalUploadFile(file: File): UploadValidationErrorKey | null {
  const normalizedMime = file.type.toLowerCase().trim();
  const validMime =
    ACCEPTED_UPLOAD_MIME_TYPES.has(normalizedMime) ||
    ((!normalizedMime ||
      normalizedMime === 'application/octet-stream' ||
      normalizedMime.startsWith('image/')) &&
      getExtensionAccepted(file.name));

  if (!validMime) {
    return 'errUnsupportedType';
  }
  if (file.size === 0) {
    return 'errEmptyFile';
  }
  const maxAllowed = isPdfFile(file) ? MAX_PDF_BYTES : MAX_IMAGE_INPUT_BYTES;
  if (file.size > maxAllowed) {
    return 'errFileTooLarge';
  }
  return null;
}

export async function prepareUploadFile(file: File): Promise<File> {
  if (!isImageFile(file)) return file;

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;
  let width = 0;
  let height = 0;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      width = bitmap.width;
      height = bitmap.height;
    }

    const needsResize =
      width > MAX_IMAGE_DIMENSION ||
      height > MAX_IMAGE_DIMENSION ||
      file.size > IMAGE_OPTIMIZE_THRESHOLD_BYTES;

    if (!needsResize && (file.type === 'image/jpeg' || file.type === 'image/png')) {
      bitmap?.close();
      return file;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap?.close();
      return file;
    }

    if (bitmap) {
      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      bitmap = null;
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
        el.src = objectUrl!;
      });
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    const encodeAtQuality = (q: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', q));

    let blob = await encodeAtQuality(0.88);
    if (blob && blob.size > MAX_SAFE_IMAGE_UPLOAD_BYTES) {
      const smaller = await encodeAtQuality(0.75);
      if (smaller && smaller.size > 0) blob = smaller;
    }
    if (blob && blob.size > MAX_SAFE_IMAGE_UPLOAD_BYTES) {
      const compact = await encodeAtQuality(0.64);
      if (compact && compact.size > 0) blob = compact;
    }

    if (!blob || blob.size === 0) return file;
    if (
      blob.size > file.size &&
      file.size <= IMAGE_OPTIMIZE_THRESHOLD_BYTES &&
      file.type === 'image/jpeg'
    ) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'medical-document';
    return new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: file.lastModified,
    });
  } catch {
    bitmap?.close();
    return file;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export interface UploadRequestError {
  category?: string;
  fileTooLarge?: boolean;
  message: string;
}

export interface UploadProgressCallbacks {
  onProgress?: (pct: number) => void;
  onAnalyzing?: () => void;
}

export async function uploadDocumentWithProgress<T>(
  endpoint: string,
  fieldName: string,
  file: File,
  language: string,
  callbacks: UploadProgressCallbacks = {},
): Promise<T> {
  const preparedFile = await prepareUploadFile(file);
  const formData = new FormData();
  formData.append(fieldName, preparedFile);
  formData.append('language', language);

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.withCredentials = true;
    xhr.timeout = 120000;
    xhr.setRequestHeader('Accept', 'application/json');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        callbacks.onProgress?.(pct);
        if (pct >= 100) {
          callbacks.onAnalyzing?.();
        }
      }
    };

    xhr.upload.onload = () => {
      callbacks.onProgress?.(100);
      callbacks.onAnalyzing?.();
    };

    xhr.onload = () => {
      const raw = (xhr.responseText || '').trim();
      let parsed: (T & { error?: string; errorCategory?: string }) | null = null;

      if (raw) {
        try {
          parsed = JSON.parse(raw) as T & { error?: string; errorCategory?: string };
        } catch {
          parsed = null;
        }
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        resolve(parsed);
        return;
      }

      if (parsed?.error || parsed?.errorCategory) {
        reject({
          category: parsed.errorCategory,
          message: parsed.error || '',
        } satisfies UploadRequestError);
        return;
      }

      if (xhr.status === 413) {
        reject({
          fileTooLarge: true,
          message: '',
        } satisfies UploadRequestError);
        return;
      }

      if (xhr.status >= 500) {
        reject({
          category: 'unknown_upstream',
          message: '',
        } satisfies UploadRequestError);
        return;
      }

      if (xhr.status === 401 || xhr.status === 403 || raw.startsWith('<')) {
        reject({
          category: 'network_failure',
          message:
            'The server session could not be verified for this upload. Please refresh the page and try again.',
        } satisfies UploadRequestError);
        return;
      }

      reject({
        category: 'malformed_response',
        message: '',
      } satisfies UploadRequestError);
    };

    xhr.onerror = () => {
      reject({
        category: 'network_failure',
        message: '',
      } satisfies UploadRequestError);
    };

    xhr.ontimeout = () => {
      reject({
        category: 'network_failure',
        message: '',
      } satisfies UploadRequestError);
    };

    xhr.send(formData);
  });
}
