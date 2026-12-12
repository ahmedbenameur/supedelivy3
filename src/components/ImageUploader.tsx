import React, { useRef, useState } from 'react';
import { ImagePlus, ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useLanguage } from '../i18n/LanguageContext';
import { ACCEPTED_IMAGE_TYPES, IMAGE_PRESETS, MAX_SOURCE_BYTES, compressImage, thumbFallback, thumbUrl } from '../utils/image';

interface ImageUploaderProps {
  /** URL actuelle de l'image (aperçu) */
  value?: string;
  kind: 'restaurant' | 'product';
  /** Obligatoire pour l'admin ; ignoré pour un restaurant (le serveur utilise son propre établissement) */
  restaurantId?: string;
  /** Appelé avec l'URL publique après un envoi réussi */
  onChange: (url: string) => void | Promise<void>;
  /** Si fourni, affiche « Supprimer » (revient à l'image par défaut) */
  onClear?: () => void | Promise<void>;
  size?: 'sm' | 'md';
  label?: string;
  disabled?: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  value,
  kind,
  restaurantId,
  onChange,
  onClear,
  size = 'md',
  label,
  disabled,
}) => {
  const { lang } = useLanguage();
  const fr = lang === 'fr';
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  const box = size === 'sm' ? 'w-12 h-12' : 'w-24 h-24';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de re-sélectionner le même fichier
    if (!file) return;
    setError(null);

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError(fr ? 'Format non pris en charge (JPEG, PNG ou WebP).' : 'صيغة غير مدعومة (JPEG أو PNG أو WebP).');
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setError(fr ? 'Image trop lourde.' : 'الصورة كبيرة جداً.');
      return;
    }

    setBusy(true);
    try {
      const preset = IMAGE_PRESETS[kind === 'restaurant' ? 'restaurant' : 'product'];
      const blob = await compressImage(file, preset.full.maxSide, preset.full.quality);
      const { url } = await api.uploadImage(blob, { kind, restaurantId });
      // Miniature pour les listes. Si elle échoue, l'app retombe sur la grande image : non bloquant.
      try {
        const thumb = await compressImage(file, preset.thumb.maxSide, preset.thumb.quality);
        await api.uploadImage(thumb, { kind, restaurantId, thumbFor: url });
      } catch {
        /* ignoré */
      }
      setBroken(false);
      await onChange(url);
    } catch (err: any) {
      setError((fr && err?.errorFr) || err?.message || (fr ? "Échec de l'envoi." : 'فشل الرفع.'));
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    if (!onClear) return;
    setError(null);
    setBusy(true);
    try {
      await onClear();
      setBroken(false);
    } catch (err: any) {
      setError((fr && err?.errorFr) || err?.message || (fr ? 'Erreur.' : 'خطأ.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div
        className={`${box} relative shrink-0 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400`}
      >
        {value && !broken ? (
          <img
            src={size === 'sm' ? thumbUrl(value) : value}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover"
            onError={size === 'sm' ? thumbFallback(value, () => setBroken(true)) : () => setBroken(true)}
          />
        ) : (
          <ImageIcon className="w-5 h-5" />
        )}
        {busy && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-stone-700" />
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-1">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={handleFile}
          disabled={disabled || busy}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => inputRef.current?.click()}
            title={fr ? 'Changer la photo' : 'تغيير الصورة'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-[11px] font-bold text-stone-800 disabled:opacity-50"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span className={size === 'sm' ? 'sr-only' : ''}>
              {label ||
                (value ? (fr ? 'Changer la photo' : 'تغيير الصورة') : fr ? 'Choisir une photo' : 'اختيار صورة')}
            </span>
          </button>
          {onClear && value && (
            <button
              type="button"
              disabled={disabled || busy}
              onClick={handleClear}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{fr ? 'Supprimer' : 'حذف'}</span>
            </button>
          )}
        </div>
        {error && <p className="text-[11px] font-bold text-red-600">{error}</p>}
      </div>
    </div>
  );
};

export default ImageUploader;
