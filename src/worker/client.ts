import type { Command } from '../simulation/commands.ts';
import type { LayoutSnapshot, ReportSnapshot, Snapshot } from '../simulation/snapshot.ts';
import type { NewPark } from '../simulation/state.ts';
import type { ThoughtCount } from '../simulation/visitors/thoughts.ts';
import { keepPark, loadPark } from '../storage/slots.ts';
import type { MessageToPage, MessageToWorker } from './messages.ts';
import { Playback } from './playback.ts';

/** Which park to open. */
export interface Start {
  readonly id: string;
  /** Set for a park that does not exist yet. */
  readonly park?: NewPark;
  /** An earlier save of the same park to go back to. */
  readonly from?: string;
}

export interface ClientEvents {
  onSnapshot(snapshot: Snapshot): void;
  onLayout(layout: LayoutSnapshot): void;
  onReport(report: ReportSnapshot, thoughts: readonly ThoughtCount[]): void;
  onSaved(savedAt: number, problem: string | undefined): void;
  onFailed(reason: string): void;
}

const wordsOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The page's only link to the simulation: commands go in, and snapshots come out. */
export class SimulationClient {
  readonly playback = new Playback();
  readonly #worker: Worker;
  readonly #waiting = new Map<number, (answer: string | undefined) => void>();
  #reference = 0;
  #isStopped = false;

  constructor(start: Start, events: ClientEvents) {
    this.#worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), {
      type: 'module',
    });
    this.#worker.onmessage = ({ data }: MessageEvent<MessageToPage>) => {
      switch (data.type) {
        case 'snapshot':
          this.playback.receive(data.snapshot);
          events.onSnapshot(data.snapshot);
          break;
        case 'layout':
          events.onLayout(data.layout);
          break;
        case 'report':
          events.onReport(data.report, data.thoughts);
          break;
        case 'answer':
          this.#settle(data.reference, data.refusal);
          break;
        case 'keep':
          // A park that is being deleted must not come back.
          if (this.#isStopped) break;
          void keepPark(data.park, data.summary).then(
            () => this.#post({ type: 'kept', problem: undefined }),
            (error: unknown) => this.#post({ type: 'kept', problem: wordsOf(error) }),
          );
          break;
        case 'saved':
          events.onSaved(data.savedAt, data.problem);
          if (data.reference !== undefined) this.#settle(data.reference, data.problem);
          break;
        case 'failed':
          events.onFailed(data.reason);
          break;
      }
    };
    this.#worker.onerror = () => events.onFailed('The game stopped unexpectedly. Reload the page.');
    const { id, park, from } = start;
    if (park) this.#post({ type: 'new', id, park });
    else if (from !== undefined) this.#post({ type: 'return', id, from });
    else {
      loadPark(id).then(
        (saved) => this.#post({ type: 'open', id, saved }),
        (error: unknown) => {
          if (!this.#isStopped) events.onFailed(wordsOf(error));
        },
      );
    }
  }

  /** Resolves with the reason if the simulation refuses, or undefined once it has worked. */
  send(command: Command): Promise<string | undefined> {
    return this.#ask((reference) => ({ type: 'command', command, reference }));
  }

  /** Asks for more about one Visitor, or about nobody. */
  watch(visitor: number | null): void {
    this.#post({ type: 'watch', visitor });
  }

  /** Resolves with the problem if the park could not be saved. */
  save(): Promise<string | undefined> {
    return this.#ask((reference) => ({ type: 'save', reference }));
  }

  stop(): void {
    this.#isStopped = true;
    this.#worker.terminate();
    for (const settle of this.#waiting.values()) settle(undefined);
    this.#waiting.clear();
  }

  #ask(message: (reference: number) => MessageToWorker): Promise<string | undefined> {
    const reference = ++this.#reference;
    return new Promise((resolve) => {
      this.#waiting.set(reference, resolve);
      this.#post(message(reference));
    });
  }

  #settle(reference: number, answer: string | undefined): void {
    this.#waiting.get(reference)?.(answer);
    this.#waiting.delete(reference);
  }

  #post(message: MessageToWorker): void {
    this.#worker.postMessage(message);
  }
}
