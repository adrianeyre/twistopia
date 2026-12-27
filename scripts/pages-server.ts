import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';

const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.webp': 'image/webp',
};

export interface PagesServer {
  readonly address: string;
  /** Every file that was asked for and is not there. */
  readonly missing: string[];
  /** Replaces the whole site at once, as a deployment does. */
  deploy(folder: string): void;
  close(): Promise<void>;
}

/**
 * A stand-in for GitHub Pages, for tests. Unlike `vite preview`, it answers 404 for a file that
 * is not there, and it can deploy another version while a page is open.
 */
export async function servePages(folder: string): Promise<PagesServer> {
  let root = folder;
  const missing: string[] = [];
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const file = normalize(pathname === '/' ? '/index.html' : pathname);
    readFile(join(root, file)).then(
      (contents) => {
        const type = TYPES[extname(file)] ?? 'application/octet-stream';
        response.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=600' });
        response.end(contents);
      },
      () => {
        missing.push(file);
        response.writeHead(404).end();
      },
    );
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    address: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    missing,
    deploy: (next) => {
      root = next;
    },
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}
