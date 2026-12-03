import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUTPUT_FILE = path.join(ROOT, 'src', 'data', 'imageManifest.json');
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function scanFolder(folderName) {
  const dirPath = path.join(PUBLIC_DIR, folderName);
  if (!fs.existsSync(dirPath)) return [];

  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE_EXTS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => `/${folderName}/${entry.name}`)
    .sort();
}

const manifest = {
  generatedAt: new Date().toISOString(),
  listings: scanFolder('listings'),
  products: scanFolder('products'),
};

fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(
  `[make-image-manifest] Wrote ${manifest.listings.length} listings and ${manifest.products.length} products to src/data/imageManifest.json`
);
