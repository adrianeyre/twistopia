import { LARGEST_FIRST_DOWNLOAD, firstDownload } from './download-size.ts';

/** Fails if a new Player would wait too long. `check:models` holds each Ride to its own limit. */
const parts = firstDownload('dist');
const total = parts.reduce((sum, { bytes }) => sum + bytes, 0);
const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
if (process.argv.includes('--list') || total > LARGEST_FIRST_DOWNLOAD) {
  for (const { file, bytes } of parts) console.log(`  ${megabytes(bytes).padStart(9)}  ${file}`);
}
if (total > LARGEST_FIRST_DOWNLOAD) {
  console.error(
    `Download check failed: the first download is ${megabytes(total)}. The limit is ` +
      `${megabytes(LARGEST_FIRST_DOWNLOAD)}.`,
  );
  process.exit(1);
}
console.log(`Download check passed: the first download is ${megabytes(total)}.`);
