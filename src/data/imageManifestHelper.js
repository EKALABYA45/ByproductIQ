import manifest from './imageManifest.json';

const ALL_PATHS = new Set([
  ...(Array.isArray(manifest.listings) ? manifest.listings : []),
  ...(Array.isArray(manifest.products) ? manifest.products : []),
]);

export function hasManifestImage(src) {
  if (!src || typeof src !== 'string') return false;
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) {
    return true;
  }
  const clean = src.split('?')[0].split('#')[0];
  return ALL_PATHS.has(clean);
}
