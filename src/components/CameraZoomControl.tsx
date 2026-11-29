import React, { useCallback, useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { getZoomInfo, setCameraZoom, type ZoomInfo } from '../utils/qrCodeHelper';

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  className?: string;
}

/**
 * Contrôle de zoom de la caméra (− / + et préréglages ×1 ×2 ×3), à placer dans le conteneur `relative` de la vidéo.
 * Invisible si la caméra ne supporte pas le zoom. Le pincement à deux doigts sur l'image fonctionne aussi.
 */
export const CameraZoomControl: React.FC<Props> = ({ videoRef, className }) => {
  const [info, setInfo] = useState<ZoomInfo | null>(null);

  const refresh = useCallback(() => {
    setInfo(getZoomInfo((videoRef.current?.srcObject as MediaStream | null) || null));
  }, [videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    refresh();
    const timer = window.setInterval(refresh, 700);
    video?.addEventListener('loadedmetadata', refresh);
    video?.addEventListener('playing', refresh);
    return () => {
      window.clearInterval(timer);
      video?.removeEventListener('loadedmetadata', refresh);
      video?.removeEventListener('playing', refresh);
    };
  }, [videoRef, refresh]);

  if (!info || info.max < info.min * 1.5) return null;

  const apply = async (v: number) => {
    await setCameraZoom((videoRef.current?.srcObject as MediaStream | null) || null, v);
    refresh();
  };
  const presets = [1, 2, 3].map((p) => info.min * p).filter((v) => v <= info.max + 1e-6);
  const stepBy = Math.max(info.step, (info.max - info.min) / 10);
  const btn =
    'h-7 min-w-7 px-1.5 rounded-full bg-black/60 text-white text-[11px] font-bold flex items-center justify-center backdrop-blur active:scale-95';

  return (
    <div
      className={`absolute bottom-1.5 right-1.5 z-20 flex items-center gap-1 ${className || ''}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button type="button" className={btn} aria-label="Zoom -" onClick={() => apply(info.value - stepBy)}>
        <Minus className="w-3.5 h-3.5" />
      </button>
      {presets.map((p) => {
        const active = Math.abs(info.value - p) < Math.max(0.15, info.step);
        return (
          <button
            key={p}
            type="button"
            className={`${btn} ${active ? 'bg-orange-500 text-white' : ''}`}
            onClick={() => apply(p)}
          >
            {`×${Math.round((p / info.min) * 10) / 10}`}
          </button>
        );
      })}
      <button type="button" className={btn} aria-label="Zoom +" onClick={() => apply(info.value + stepBy)}>
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
