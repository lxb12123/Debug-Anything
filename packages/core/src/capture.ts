import sharp from 'sharp';
import { ensureTempDir, TEMP_DIR } from './log-buffer.js';
import * as fs from 'node:fs';
import * as path from 'node:path';

const MAX_WIDTH = 1024;

export interface ProcessedImage {
  buffer: Buffer;
  width: number;
  height: number;
  format: 'webp';
  base64: string;
}

export async function processImage(input: Buffer): Promise<ProcessedImage> {
  const metadata = await sharp(input).metadata();
  const currentWidth = metadata.width ?? MAX_WIDTH;

  let pipeline = sharp(input).grayscale();

  if (currentWidth > MAX_WIDTH) {
    pipeline = pipeline.resize({ width: MAX_WIDTH });
  }

  const result = await pipeline.webp({ quality: 70 }).toBuffer({ resolveWithObject: true });

  return {
    buffer: result.data,
    width: result.info.width,
    height: result.info.height,
    format: 'webp',
    base64: result.data.toString('base64'),
  };
}

export async function captureScreen(): Promise<ProcessedImage> {
  const screenshot = await import('screenshot-desktop');
  const imgBuffer = await screenshot.default() as Buffer;
  return processImage(imgBuffer);
}

export async function captureAndSave(): Promise<string> {
  const image = await captureScreen();
  ensureTempDir();
  const outPath = path.join(TEMP_DIR, 'last-capture.webp');
  fs.writeFileSync(outPath, image.buffer);
  return outPath;
}
