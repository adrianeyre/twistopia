import type { ParkState } from './state.ts';

/** Something that happened which the Player should know about. */
export interface NewsItem {
  /** Counts up from 1, so the page can tell what it has already shown. */
  readonly number: number;
  readonly step: number;
  readonly kind: 'good' | 'bad' | 'info';
  readonly text: string;
  /** The object it is about, if there is one, so that the page can show it. */
  readonly about: number | null;
}

/** Older news is forgotten. */
const KEPT = 30;

export function tell(
  state: ParkState,
  kind: NewsItem['kind'],
  text: string,
  about: number | null = null,
): void {
  const number = (state.news.at(-1)?.number ?? 0) + 1;
  state.news = [...state.news, { number, step: state.step, kind, text, about }].slice(-KEPT);
}
