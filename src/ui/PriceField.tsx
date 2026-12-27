import { useId, useState } from 'react';
import { HIGHEST_PRICE } from '../simulation/commands.ts';

const STEP = 50;

interface PriceFieldProps {
  readonly label: string;
  /** Pennies. */
  readonly price: number;
  readonly onChange: (price: number) => void;
}

/** A price in pounds, with buttons for small changes. */
export function PriceField({ label, price, onChange }: PriceFieldProps) {
  const id = useId();
  const [typed, setTyped] = useState<string>();
  const change = (pennies: number) =>
    onChange(Math.min(HIGHEST_PRICE, Math.max(0, Math.round(pennies))));
  const finish = () => {
    const pounds = Number(typed);
    if (typed !== undefined && typed.trim() !== '' && Number.isFinite(pounds)) change(pounds * 100);
    setTyped(undefined);
  };
  return (
    <div className="price">
      <label htmlFor={id}>{label}</label>
      <button
        type="button"
        aria-label={`Lower ${label.toLowerCase()}`}
        disabled={price <= 0}
        onClick={() => change(price - STEP)}
      >
        −
      </button>
      <span className="pounds">
        £
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={typed ?? (price / 100).toFixed(2)}
          onChange={(event) => setTyped(event.currentTarget.value)}
          onBlur={finish}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </span>
      <button
        type="button"
        aria-label={`Raise ${label.toLowerCase()}`}
        disabled={price >= HIGHEST_PRICE}
        onClick={() => change(price + STEP)}
      >
        +
      </button>
      {price === 0 && <span className="help">Free</span>}
    </div>
  );
}
