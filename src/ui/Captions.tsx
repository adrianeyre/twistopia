import { useEffect } from 'react';
import { useCaptions } from '../stores/captions.ts';
import { useSettings } from '../stores/settings.ts';

const CAPTION_SECONDS = 5;

/** Subtitles for important sounds, for Players who cannot hear them. */
export function Captions() {
  const isOn = useSettings((state) => state.subtitles);
  const { text, number, clear } = useCaptions();
  useEffect(() => {
    const timer = setTimeout(clear, CAPTION_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [number, clear]);
  if (!isOn || !text) return null;
  return (
    <p className="caption" data-testid="caption">
      {text}
    </p>
  );
}
