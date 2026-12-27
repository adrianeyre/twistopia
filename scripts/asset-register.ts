/** Rules for the asset licence register. See ADR 0007 and CONTRIBUTING.md. */

/** Licences that allow redistribution. Add to this list only after reading the licence itself. */
export const ALLOWED_LICENCES = [
  'CC0-1.0',
  'CC-BY-3.0',
  'CC-BY-4.0',
  // Made for Twistopia by the project itself.
  'Own work',
] as const;

export const ASSET_KINDS = ['model', 'texture', 'font', 'sound'] as const;

const ASSET_EXTENSIONS = new Set([
  // Models
  ...['3ds', 'abc', 'bin', 'blend', 'dae', 'drc', 'fbx', 'glb', 'gltf', 'max', 'mtl', 'obj'],
  ...['ply', 'stl', 'usd', 'usda', 'usdc', 'usdz', 'vrm'],
  // Textures and images
  ...['avif', 'basis', 'bmp', 'dds', 'exr', 'gif', 'hdr', 'ico', 'jpeg', 'jpg', 'ktx', 'ktx2'],
  ...['png', 'psd', 'svg', 'tga', 'tif', 'tiff', 'webp'],
  // Fonts
  ...['eot', 'otf', 'ttf', 'woff', 'woff2'],
  // Sounds and video
  ...['aac', 'aif', 'aiff', 'flac', 'm4a', 'mid', 'mp3', 'mp4', 'ogg', 'opus', 'wav', 'webm'],
  // Archives, which could hide any of the above
  ...['7z', 'gz', 'rar', 'tar', 'zip'],
]);

export function isAssetFile(path: string): boolean {
  const extension = /\.([^./]+)$/.exec(path)?.[1];
  return extension !== undefined && ASSET_EXTENSIONS.has(extension.toLowerCase());
}

const REQUIRED_FIELDS = [
  'file',
  'kind',
  'title',
  'source',
  'author',
  'licence',
  'changes',
] as const;
const KNOWN_FIELDS = new Set<string>([...REQUIRED_FIELDS, 'permission']);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLink(value: unknown): boolean {
  return typeof value === 'string' && URL.canParse(value) && /^https?:/.test(value);
}

/** Compares the register with the asset files in the repository. Returns every problem found. */
export function findRegisterProblems(register: unknown, files: readonly string[]): string[] {
  if (!isObject(register) || !Array.isArray(register['assets'])) {
    return ['The register must be an object with an "assets" list.'];
  }
  const problems: string[] = [];
  const assetFiles = new Set(files.filter(isAssetFile));
  const registered = new Set<string>();

  register['assets'].forEach((entry: unknown, index) => {
    if (!isObject(entry)) {
      problems.push(`Entry ${index + 1} is not an object.`);
      return;
    }
    const file = entry['file'];
    const name = typeof file === 'string' && file !== '' ? file : `Entry ${index + 1}`;

    for (const field of REQUIRED_FIELDS) {
      const value = entry[field];
      if (typeof value !== 'string' || value.trim() === '') {
        problems.push(`${name}: "${field}" is missing.`);
      }
    }
    for (const field of Object.keys(entry)) {
      if (!KNOWN_FIELDS.has(field)) problems.push(`${name}: "${field}" is not a known field.`);
    }
    if (entry['kind'] && !(ASSET_KINDS as readonly unknown[]).includes(entry['kind'])) {
      problems.push(`${name}: kind must be one of ${ASSET_KINDS.join(', ')}.`);
    }
    if (entry['licence'] && !(ALLOWED_LICENCES as readonly unknown[]).includes(entry['licence'])) {
      problems.push(
        `${name}: licence "${String(entry['licence'])}" is not allowed. ` +
          `Allowed: ${ALLOWED_LICENCES.join(', ')}.`,
      );
    }
    if (entry['source'] && !isLink(entry['source'])) {
      problems.push(`${name}: "source" must be a web link.`);
    }
    if ('permission' in entry && !isLink(entry['permission'])) {
      problems.push(`${name}: "permission" must be a web link to the written permission.`);
    }
    if (typeof file === 'string' && file !== '') {
      if (registered.has(file)) problems.push(`${file}: has more than one entry.`);
      registered.add(file);
      if (!assetFiles.has(file)) problems.push(`${file}: has an entry, but there is no such file.`);
    }
  });

  for (const file of assetFiles) {
    if (!registered.has(file)) problems.push(`${file}: has no entry in the register.`);
  }
  return problems;
}
