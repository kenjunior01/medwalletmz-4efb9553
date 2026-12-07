import { useRef, useState } from 'react';
import { Upload, CheckCircle2, Loader2, X } from '@/components/icons/lucide-compat';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

interface LicenseUploadProps {
  onFileSelect?: (file: File) => void;
  label?: string;
  accept?: string;
  className?: string;
  slot?: string;
  description?: string;
  value?: string | null;
  onUploaded?: (payload: any) => void;
}

export function LicenseUpload({
  onFileSelect,
  label = 'Carregar licença',
  description,
  accept = 'image/*,.pdf',
  className,
  slot = 'license',
  value,
  onUploaded,
}: LicenseUploadProps) {
  const [fileName, setFileName] = useState<string | null>(value ? value.split('/').pop() || 'Documento carregado' : null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    onFileSelect?.(file);

    if (!onUploaded) {
      setFileName(file.name);
      return;
    }

    setUploading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) {
        throw new Error('Inicie sessão primeiro para carregar o documento.');
      }
      const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
      const path = `${uid}/${slot}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('licenses')
        .upload(path, file, { upsert: true });

      if (upErr) throw upErr;

      setFileName(file.name);
      onUploaded(path);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar documento. Tente novamente.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const hasFile = Boolean(fileName || value);

  return (
    <div
      className={cn(
        'border-2 border-dashed border-border rounded-xl p-4 text-center hover:border-primary/50 transition-colors cursor-pointer relative',
        hasFile && 'border-primary/50 bg-primary/5',
        uploading && 'opacity-60 pointer-events-none',
        className
      )}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleFile} />
      {uploading ? (
        <div className="flex flex-col items-center gap-1 py-1">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <p className="text-xs font-medium text-primary">A carregar documento...</p>
        </div>
      ) : hasFile ? (
        <div className="flex items-center justify-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
          <p className="text-xs font-medium text-primary truncate max-w-[220px]">{fileName || 'Documento carregado'}</p>
          <button
            type="button"
            aria-label="Remover documento"
            className="h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              setFileName(null);
              setError(null);
              onUploaded?.('');
            }}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <>
          <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          {description && <p className="text-[10px] text-muted-foreground/70 mt-1">{description}</p>}
        </>
      )}
      {error && <p className="text-[11px] text-destructive mt-2">{error}</p>}
    </div>
  );
}
