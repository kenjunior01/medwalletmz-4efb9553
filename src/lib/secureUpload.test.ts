import { describe, expect, it } from 'vitest';
import { createPrivateUploadPath, MEDICAL_MAX_BYTES, validateMedicalUpload } from './secureUpload';

describe('secure medical uploads', () => {
  it('accepts normal PDF and image uploads', () => {
    expect(() => validateMedicalUpload(new File(['pdf'], 'report.pdf', { type: 'application/pdf' }), 'document')).not.toThrow();
    expect(() => validateMedicalUpload(new File(['png'], 'scan.png', { type: 'image/png' }), 'image')).not.toThrow();
  });

  it('rejects executable uploads and oversized files', () => {
    expect(() => validateMedicalUpload(new File(['exe'], 'malware.exe', { type: 'application/octet-stream' }), 'document')).toThrow();
    expect(() => validateMedicalUpload(new File([new Uint8Array(MEDICAL_MAX_BYTES + 1)], 'large.pdf', { type: 'application/pdf' }), 'document')).toThrow();
  });

  it('creates owner-prefixed paths without original filenames', () => {
    const path = createPrivateUploadPath('user-123', new File(['pdf'], 'private name.pdf', { type: 'application/pdf' }), 'medical-records');
    expect(path).toMatch(/^medical-records\/user-123\//);
    expect(path).not.toContain('private');
  });
});
