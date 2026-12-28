import { useRef } from 'react';
import { loadPark, savePark } from '../storage/slots.ts';
import type { ParkSummary } from '../storage/parks.ts';
import { useBackups } from '../stores/backups.ts';
import { useSettings } from '../stores/settings.ts';

/** The checks for park files are only downloaded by Players who use them. */
const load = () => import('../storage/park-file.ts');

/** Gives one saved park to the Player as a file. */
export async function exportPark({ id, name }: Pick<ParkSummary, 'id' | 'name'>): Promise<void> {
  const saved = await loadPark(id);
  if (!saved) throw new Error('This park could not be found.');
  const { fileNameFor, packPark } = await load();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await packPark(saved));
  link.download = fileNameFor(name);
  link.click();
  // The browser needs the address until the download has begun.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  useBackups.getState().remember();
}

/** Adds a park from a file to this browser, and returns its name. */
export async function importPark(file: File): Promise<string> {
  const { asNewSave, unpackPark } = await load();
  const { park, summary } = asNewSave(await unpackPark(file));
  await savePark(park, summary);
  return summary.name;
}

export function ImportButton({
  isDisabled,
  onFile,
}: {
  /** Set while there is no room for another park. */
  readonly isDisabled: boolean;
  readonly onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className="large"
        disabled={isDisabled}
        aria-describedby={isDisabled ? 'full' : undefined}
        onClick={() => input.current?.click()}
      >
        Import a park
      </button>
      <input
        ref={input}
        type="file"
        hidden
        accept=".twistopia"
        data-testid="import"
        onChange={(event) => {
          const { files } = event.currentTarget;
          const file = files?.[0];
          // The same file can be chosen again after a problem.
          if (file) onFile(file);
          event.currentTarget.value = '';
        }}
      />
    </>
  );
}

/** Asks the Player, from time to time, to keep a copy of their parks. */
export function ExportReminder({
  park,
  onExport,
}: {
  readonly park: ParkSummary;
  readonly onExport: () => void;
}) {
  const { isDue, remember } = useBackups();
  const { remindToExport, change } = useSettings();
  if (!remindToExport || !isDue(park.savedAt)) return null;
  return (
    <section className="warning reminder" aria-label="Keep a copy of your park">
      <p>
        Your parks are only in this browser. Clearing its data would delete them. Export{' '}
        <strong>{park.name}</strong> to keep a copy.
      </p>
      <div className="row">
        <button type="button" className="primary" onClick={onExport}>
          Export now
        </button>
        <button type="button" onClick={remember}>
          Not now
        </button>
        <button type="button" onClick={() => change({ remindToExport: false })}>
          Do not remind me
        </button>
      </div>
    </section>
  );
}
