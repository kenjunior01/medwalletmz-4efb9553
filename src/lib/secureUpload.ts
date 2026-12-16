export const MEDICAL_MAX_BYTES = 20 * 1024 * 1024;

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/heic', 'image/heif']);
const DOCUMENT_TYPES = new Set(['application/pdf', ...IMAGE_TYPES]);
const AUDIO_TYPES = new Set(['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/wav']);

export function validateMedicalUpload(file: File, kind: 'image' | 'document' | 'audio'): void {
  if (!file || file.size <= 0) throw new Error('Ficheiro vazio.');
  if (file.size > MEDICAL_MAX_BYTES) throw new Error('O ficheiro deve ter no máximo 20 MB.');

  const allowed = kind === 'image' ? IMAGE_TYPES : kind === 'document' ? DOCUMENT_TYPES : AUDIO_TYPES;
  if (!allowed.has(file.type.toLowerCase())) throw new Error('Tipo de ficheiro não permitido.');
}

export function createPrivateUploadPath(userId: string, file: File, folder = 'documents'): string {
  const mimeExtension: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/heic': 'heic',
    'image/heif': 'heif',
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mpeg': 'mp3',
    'audio/mp4': 'm4a',
    'audio/wav': 'wav',
  };
  const extension = mimeExtension[file.type.toLowerCase()]
    ?? file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  const safeExtension = extension || 'bin';
  const randomId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${folder}/${userId}/${randomId}.${safeExtension}`;
}
