import type { SavedState } from '../simulation/save.ts';

/** A park for local storage, which has little room and holds only text. */
export interface PackedState {
  readonly version: number;
  /** Of the park before it was packed. */
  readonly checksum: number;
  /** The whole park as JSON, compressed, in base64. */
  readonly packed: string;
}

/** Few enough at a time to pass as arguments. */
const CHUNK = 0x8000;

/** Safari would count a `Blob` here as something that the page asks for. */
async function through(
  data: Uint8Array<ArrayBuffer>,
  { readable, writable }: CompressionStream | DecompressionStream,
): Promise<ArrayBuffer> {
  const writer = writable.getWriter();
  const written = writer.write(data).then(() => writer.close());
  const [result] = await Promise.all([new Response(readable).arrayBuffer(), written]);
  return result;
}

export async function pack({ version, checksum, state }: SavedState): Promise<PackedState> {
  const bytes = new Uint8Array(
    await through(new TextEncoder().encode(state), new CompressionStream('gzip')),
  );
  let text = '';
  for (let start = 0; start < bytes.length; start += CHUNK) {
    text += String.fromCharCode(...bytes.subarray(start, start + CHUNK));
  }
  return { version, checksum, packed: btoa(text) };
}

/** Throws if it was damaged. */
export async function unpack({ version, checksum, packed }: PackedState): Promise<SavedState> {
  const bytes = Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0));
  const text = await through(bytes, new DecompressionStream('gzip'));
  return { version, checksum, state: new TextDecoder().decode(text) };
}
