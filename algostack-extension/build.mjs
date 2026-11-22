import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isWatch = process.argv.includes('--watch');
const distDir = path.join(__dirname, 'dist');

// Simple CRC32 for valid PNG generation
function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return crc ^ -1;
}

function createPngIcon(width, height) {
  const rowSize = 1 + width * 4;
  const buffer = Buffer.alloc(rowSize * height);

  const cx = width / 2;
  const cy = height / 2;
  const r = width * 0.44;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    buffer[rowOffset] = 0; // Filter byte
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);

      if (dx <= r && dy <= r) {
        // Indigo gradient fill (#6366f1 to #4338ca)
        const t = y / height;
        buffer[pxOffset] = Math.round(99 * (1 - t) + 67 * t);
        buffer[pxOffset + 1] = Math.round(102 * (1 - t) + 56 * t);
        buffer[pxOffset + 2] = Math.round(241 * (1 - t) + 202 * t);
        buffer[pxOffset + 3] = 255;
      } else {
        buffer[pxOffset] = 0;
        buffer[pxOffset + 1] = 0;
        buffer[pxOffset + 2] = 0;
        buffer[pxOffset + 3] = 0;
      }
    }
  }

  const idatData = zlib.deflateSync(buffer);

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const crc = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crc >>> 0, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', idatData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function ensureDirSync(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyStaticFiles() {
  ensureDirSync(path.join(distDir, 'popup'));
  ensureDirSync(path.join(distDir, 'icons'));
  ensureDirSync(path.join(__dirname, 'icons'));

  // Copy manifest
  fs.copyFileSync(
    path.join(__dirname, 'manifest.json'),
    path.join(distDir, 'manifest.json')
  );

  // Copy popup assets
  fs.copyFileSync(
    path.join(__dirname, 'src', 'popup', 'popup.html'),
    path.join(distDir, 'popup', 'popup.html')
  );
  fs.copyFileSync(
    path.join(__dirname, 'src', 'popup', 'popup.css'),
    path.join(distDir, 'popup', 'popup.css')
  );

  // Generate icons if not present
  for (const size of [16, 48, 128]) {
    const iconBuffer = createPngIcon(size, size);
    fs.writeFileSync(path.join(__dirname, 'icons', `icon${size}.png`), iconBuffer);
    fs.writeFileSync(path.join(distDir, 'icons', `icon${size}.png`), iconBuffer);
  }

  console.log('[Build] Static files & icons copied.');
}

async function build() {
  console.log('[Build] Starting extension build...');

  ensureDirSync(distDir);
  copyStaticFiles();

  const commonOptions = {
    bundle: true,
    sourcemap: true,
    target: ['chrome100'],
    logLevel: 'info',
  };

  try {
    // 1. Content script (Must be IIFE so it runs in isolated world without module errors)
    await esbuild.build({
      ...commonOptions,
      entryPoints: [path.join(__dirname, 'src', 'content', 'leetcodeDetector.ts')],
      outfile: path.join(distDir, 'content', 'leetcodeDetector.js'),
      format: 'iife',
    });

    // 2. Background service worker (ESM for Manifest V3 service worker)
    await esbuild.build({
      ...commonOptions,
      entryPoints: [path.join(__dirname, 'src', 'background', 'serviceWorker.ts')],
      outfile: path.join(distDir, 'background', 'serviceWorker.js'),
      format: 'esm',
    });

    // 3. Popup script (IIFE for HTML script tag)
    await esbuild.build({
      ...commonOptions,
      entryPoints: [path.join(__dirname, 'src', 'popup', 'popup.ts')],
      outfile: path.join(distDir, 'popup', 'popup.js'),
      format: 'iife',
    });

    // 4. AlgoStack Auth Bridge script
    await esbuild.build({
      ...commonOptions,
      entryPoints: [path.join(__dirname, 'src', 'content', 'algostackBridge.ts')],
      outfile: path.join(distDir, 'content', 'algostackBridge.js'),
      format: 'iife',
    });

    console.log('[Build] ✓ AlgoStack extension built successfully in dist/');
  } catch (err) {
    console.error('[Build] ✗ Build failed:', err);
    process.exit(1);
  }
}

if (isWatch) {
  console.log('[Build] Watching for changes...');
  build();
  fs.watch(path.join(__dirname, 'src'), { recursive: true }, () => {
    console.log('[Build] Change detected in src, rebuilding...');
    build();
  });
} else {
  build();
}
