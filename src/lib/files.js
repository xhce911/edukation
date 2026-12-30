import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './firebase';

// Allowed document formats for the repository.
export const ALLOWED_FORMATS = ['pdf', 'docx', 'doc', 'xls', 'xlsx', 'ppt', 'pptx'];

const MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export function isAllowedFile(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  return ALLOWED_FORMATS.includes(ext);
}

export function fileFormat(name) {
  return (name.split('.').pop() || '').toLowerCase();
}

export function formatLabel(name) {
  return fileFormat(name).toUpperCase();
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i += 1;
  }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`;
}

const DEMO_MAX = 2.5 * 1024 * 1024; // keep localStorage-friendly

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function makeMeta(file, url) {
  return {
    fileUrl: url,
    fileName: file.name,
    fileSize: file.size,
    format: fileFormat(file.name),
  };
}

/**
 * Upload a file. With Firebase it goes to Cloud Storage (returns a download
 * URL). In demo mode the file is read as a data URL so it stays local.
 */
export async function uploadFile(file) {
  const ext = fileFormat(file.name);
  if (!ALLOWED_FORMATS.includes(ext)) {
    throw new Error(`Formato no permitido. Usa: ${ALLOWED_FORMATS.join(', ').toUpperCase()}.`);
  }

  if (!isFirebaseConfigured) {
    if (file.size > DEMO_MAX) {
      throw new Error('En modo demo el máximo es de 2,5 MB por archivo. Conecta Firebase para archivos mayores.');
    }
    const url = await readAsDataURL(file);
    return makeMeta(file, url);
  }

  const path = `materiales/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file, { contentType: MIME[ext] || file.type });
  const url = await getDownloadURL(fileRef);
  return makeMeta(file, url);
}

export async function deleteFile(url) {
  if (!isFirebaseConfigured) return;
  if (!url || !url.startsWith('https://firebasestorage.googleapis.com')) return;
  try {
    await deleteObject(ref(storage, url));
  } catch {
    // best-effort: the object may already be gone.
  }
}

/**
 * Trigger a browser download for a file referenced by URL (http/https or data URL).
 */
export async function downloadFile(fileUrl, fileName) {
  try {
    const res = await fetch(fileUrl);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = fileName || 'material';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
  } catch {
    // Fallback: open in a new tab (works for normal URLs).
    window.open(fileUrl, '_blank', 'noopener');
  }
}