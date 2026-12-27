import { useEffect, useState } from 'react';
import { useLoading } from '../stores/loading.ts';

/** Most models come at once, and a card that flashes by would only distract. */
const PATIENCE_MS = 400;

/** Shows how many models are still on their way. The park can be played meanwhile. */
export function LoadingCard() {
  const { wanted, done } = useLoading();
  const isBusy = done < wanted;
  const [isSlow, setSlow] = useState(false);
  useEffect(() => {
    if (!isBusy) return;
    const timer = setTimeout(() => setSlow(true), PATIENCE_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [isBusy]);
  if (!isBusy || !isSlow) return null;
  return (
    <div className="card loading">
      <label>
        Loading models: {done} of {wanted}
        <progress max={wanted} value={done} />
      </label>
    </div>
  );
}
