import { useId } from 'react';
import type { ReactNode } from 'react';

/** One line in a list of figures. */
export function Figure({
  name,
  value,
}: {
  readonly name: string;
  readonly value: string | number;
}) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** A row of buttons under one label. */
export function Choice({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <span id={id}>{label}</span>
      <div role="group" aria-labelledby={id} className="segments wrap">
        {children}
      </div>
    </div>
  );
}

interface SliderProps {
  readonly label: string;
  /** The value in words. */
  readonly text: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
}

export function Slider({ label, text, onChange, ...range }: SliderProps) {
  const id = useId();
  return (
    <div className="field">
      <div className="row spread">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{text}</output>
      </div>
      <input
        id={id}
        type="range"
        aria-valuetext={text}
        {...range}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

/** A bar from 0 to 100, with the number and a word, so that it never relies on colour. */
export function Meter({
  label,
  value,
  isBad = false,
}: {
  readonly label: string;
  readonly value: number;
  readonly isBad?: boolean;
}) {
  const id = useId();
  return (
    <div className={isBad ? 'meter bad' : 'meter'}>
      <span id={id}>{label}</span>
      <meter aria-labelledby={id} min={0} max={100} value={value} />
      <span>
        {isBad && <span aria-hidden="true">! </span>}
        {Math.round(value)}
      </span>
    </div>
  );
}
