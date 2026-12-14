import { mkdirSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '../src-tauri/icons');
mkdirSync(iconsDir, { recursive: true });

// Minimal 1x1 transparent PNG header
const minimalPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

writeFileSync(resolve(iconsDir, '32x32.png'), minimalPng);
writeFileSync(resolve(iconsDir, '128x128.png'), minimalPng);
writeFileSync(resolve(iconsDir, '128x128@2x.png'), minimalPng);
writeFileSync(resolve(iconsDir, 'icon.ico'), minimalPng);
writeFileSync(resolve(iconsDir, 'icon.icns'), minimalPng);

console.log('Tauri icons generated in src-tauri/icons/');

