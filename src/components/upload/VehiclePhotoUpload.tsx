import { useRef, useState } from 'react';
import { Upload, Loader2, X } from '@/components/icons/lucide-compat';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

type PhotoSlot = 'front' | 'back' | 'side' | 'interior';

const SLOTS: { key: PhotoSlot; label: string }[] = [
  { key: 'front', label: 'Frente' },
  { key: 'back', label: 'Traseira' },
  { key: 'side', label: 'Lateral' },
  { key: 'interior', label: 'Interior' },
];

interface VehiclePhotoUploadProps {
  onFileSelect?: (file: File) => void;
  label?: string;
  accept?: string;
  className?: string;
  driverId?: string;
  photos?: Record<string, string | null | undefined>;
  onChange?: (payload: Record<string, string | null>) => void;
  required?: string[];
}

export function VehiclePhotoUpload({
  onFileSelect,
  label = 'Carregar foto do veículo',
  accept = 'image/*',
  className,
  driverId,
  photos,
  onChange,
  required = [],
}: VehiclePhotoUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const slotRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      onFileSelect?.(file);
    }
  };

  const handleSlotFile = async (slot: PhotoSlot, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploadingSlot(slot);
    onFileSelect?.(file);

    try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = driverId || authData?.user?.id || 'driver';
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${uid}/${slot}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('vehicle-photos')
        .upload(path, file, { upsert: true });

      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from('vehicle-photos').getPublicUrl(path);
      const next: Record<string, string | null> = {
        front: photos?.front ?? null,
        side: photos?.side ?? null,
        back: photos?.back ?? null,
        interior: photos?.interior ?? null,
        [slot]: pub.publicUrl,
      };
      onChange?.(next);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar foto do veículo.');
    } finally {
      setUploadingSlot(null);
      const el = slotRefs.current[slot];
      if (el) el.value = '';
    }
  };

  if (onChange) {
    return (
      <div className={cn('space-y-3', className)}>
        <div className="grid grid-cols-2 gap-3">
          {SLOTS.map(({ key, label: slotLabel }) => {
            const url = photos?.[key] || null;
            const isReq = required.includes(key);
            const isUploading = uploadingSlot === key;

            return (
              <div
                key={key}
                className={cn(
                  'border-2 border-dashed border-border rounded-xl p-3 text-center hover:border-primary/50 transition-colors cursor-pointer relative min-h-[116px] flex flex-col items-center justify-center',
                  url && 'border-primary/50 bg-primary/5',
                  isUploading && 'opacity-60 pointer-events-none'
                )}
                onClick={() => slotRefs.current[key]?.click()}
              >
                <input
                  ref={(el) => { slotRefs.current[key] = el; }}
                  type="file"
                  accept={accept}
                  className="hidden"
                  onChange={(e) => handleSlotFile(key, e)}
                />
                {isUploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                ) : url ? (
                  <div className="relative w-full">
                    <img src={url} alt={slotLabel} className="max-h-20 mx-auto rounded-lg object-cover" />
                    <button
                      type="button"
                      aria-label={`Remover foto ${slotLabel}`}
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange({
                          front: photos?.front ?? null,
                          side: photos?.side ?? null,
                          back: photos?.back ?? null,
                          interior: photos?.interior ?? null,
                          [key]: null,
                        });
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <p className="text-[10px] font-medium text-primary mt-1">{slotLabel}</p>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 mb-1.5 text-muted-foreground" />
                    <p className="text-xs font-medium text-muted-foreground">
                      {slotLabel}{isReq ? ' *' : ''}
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
        {error && <p className="text-xs text-destructive text-center">{error}</p>}
      </div>
    );
  }

  return (
    <div className={cn('border-2 border-dashed border-border rounded-xl p-4 text-center hover:border-primary/50 transition-colors cursor-pointer', className)} onClick={() => inputRef.current?.click()}>
      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleFile} />
      {preview ? (
        <img src={preview} alt="Preview" className="max-h-24 mx-auto rounded-lg object-contain" />
      ) : (
        <>
          <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
        </>
      )}
    </div>
  );
}
