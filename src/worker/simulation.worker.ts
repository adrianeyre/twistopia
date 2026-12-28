import { STALLS } from '../simulation/content/catalogue.ts';
import { dateAt, formatDate, monthNumber } from '../simulation/calendar.ts';
import { startPark } from '../simulation/challenge.ts';
import { SimulationRunner } from '../simulation/runner.ts';
import { DamagedSave, SAVE_VERSION, deserialise, serialise } from '../simulation/save.ts';
import { takeLayout, takeSnapshot } from '../simulation/snapshot.ts';
import type { ParkState } from '../simulation/state.ts';
import { commonThoughts } from '../simulation/visitors/thoughts.ts';
import { pack } from '../storage/packing.ts';
import { checkpointId, loadPark, savePark } from '../storage/parks.ts';
import type { SavedState } from '../simulation/save.ts';
import type { MessageToPage, MessageToWorker } from './messages.ts';

const TICKS_PER_SECOND = 60;
/** The page fills in the movement between snapshots. */
const SNAPSHOTS_PER_SECOND = 30;
const REPORTS_PER_SECOND = 2;
const AUTOSAVE_SECONDS = 30;

// The page's types describe `self` as a window, so name only the two members a worker needs.
const worker = self as unknown as {
  onmessage: ((event: MessageEvent<MessageToWorker>) => void) | null;
  postMessage(message: MessageToPage, transfer?: Transferable[]): void;
};
const products = STALLS.map(({ id }) => id);

let parkId = '';
let runner: SimulationRunner | undefined;
/** The parts of the park that the page already has. Changed parts are always new objects. */
let sent: { objects: unknown; version: number; name: string } | undefined;
let lastSaved = '';
let watched: number | null = null;
/** Settles the save that the page is putting away, with the problem if there was one. */
let kept: ((problem: string | undefined) => void) | undefined;
/** One save at a time, so that an older one can never land on top of a newer one. */
let saving: Promise<unknown> = Promise.resolve();

function sendSnapshot(state: ParkState): void {
  if (
    sent?.objects !== state.objects ||
    sent.version !== state.layoutVersion ||
    sent.name !== state.name
  ) {
    sent = { objects: state.objects, version: state.layoutVersion, name: state.name };
    worker.postMessage({ type: 'layout', layout: takeLayout(state) });
  }
  const snapshot = takeSnapshot(state, products, watched);
  worker.postMessage({ type: 'snapshot', snapshot }, [snapshot.visitors.buffer]);
}

const summaryOf = (state: ParkState, id: string, savedAt: number) => ({
  id,
  name: state.name,
  mode: state.mode,
  date: formatDate(dateAt(state.step)),
  savedAt,
  version: SAVE_VERSION,
});

/** Keeps a second save from the start of each month, for a Player who wants to go back. */
function keepCheckpoint(state: ParkState): void {
  if (state.failed) return;
  const id = checkpointId(parkId, monthNumber(state.step));
  const park = { id, ...serialise(state) };
  const summary = { ...summaryOf(state, id, Date.now()), of: parkId };
  // The ordinary save reports any problem with the browser's storage.
  saving = saving.then(() => savePark(park, summary)).catch(() => undefined);
}

/** Only the page can write to local storage, so it puts away what is ready here. */
const keep = async (saved: SavedState, state: ParkState, savedAt: number) => {
  const park = { id: parkId, ...(await pack(saved)) };
  const summary = summaryOf(state, parkId, savedAt);
  return new Promise<string | undefined>((resolve) => {
    kept = resolve;
    worker.postMessage({ type: 'keep', park, summary });
  });
};

/** The slow parts of a save happen here, not on the page, so that drawing never stops for one. */
function save(reference?: number): void {
  saving = saving.then(async () => {
    if (!runner) return;
    const { state } = runner;
    const savedAt = Date.now();
    let problem: string | undefined;
    try {
      const saved = serialise(state);
      if (saved.state !== lastSaved) {
        problem = await keep(saved, state, savedAt);
        if (problem === undefined) lastSaved = saved.state;
      }
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
    worker.postMessage({ type: 'saved', reference, savedAt, problem });
  });
}

function begin(state: ParkState): void {
  const current = new SimulationRunner(state);
  runner = current;
  let lastTime = performance.now();
  let [lastSnapshot, lastReport, lastSave] = [0, 0, lastTime];
  sendSnapshot(state);
  const sendReport = () => {
    const thoughts = commonThoughts(state);
    worker.postMessage({ type: 'report', report: state.report, thoughts });
  };
  sendReport();
  let month = monthNumber(state.step);

  setInterval(() => {
    const now = performance.now();
    current.advance((now - lastTime) / 1000);
    lastTime = now;
    if (now - lastSnapshot >= 1000 / SNAPSHOTS_PER_SECOND - 4) {
      lastSnapshot = now;
      sendSnapshot(state);
    }
    if (now - lastReport >= 1000 / REPORTS_PER_SECOND) {
      lastReport = now;
      sendReport();
    }
    if (monthNumber(state.step) !== month) {
      month = monthNumber(state.step);
      keepCheckpoint(state);
    }
    if (now - lastSave >= AUTOSAVE_SECONDS * 1000) {
      lastSave = now;
      save();
    }
  }, 1000 / TICKS_PER_SECOND);
}

/** Opens what the page has found, or an earlier month from the database. */
async function load(find: () => Promise<SavedState | undefined>): Promise<void> {
  try {
    const saved = await find();
    if (!saved) throw new DamagedSave('This park could not be found.');
    const state = deserialise(saved);
    lastSaved = saved.state;
    begin(state);
  } catch (error) {
    worker.postMessage({
      type: 'failed',
      reason: error instanceof Error ? error.message : String(error),
    });
  }
}

worker.onmessage = ({ data }) => {
  switch (data.type) {
    case 'new':
      parkId = data.id;
      begin(startPark(data.park));
      save();
      break;
    case 'open':
      parkId = data.id;
      void load(() => Promise.resolve(data.saved));
      break;
    case 'return': {
      const { from } = data;
      parkId = data.id;
      void load(() => loadPark(from));
      break;
    }
    case 'kept':
      kept?.(data.problem);
      break;
    case 'command': {
      const refusal = runner?.send(data.command);
      worker.postMessage({ type: 'answer', reference: data.reference, refusal });
      if (runner) sendSnapshot(runner.state);
      break;
    }
    case 'watch':
      watched = data.visitor;
      if (runner) sendSnapshot(runner.state);
      break;
    case 'save':
      save(data.reference);
      break;
  }
};
