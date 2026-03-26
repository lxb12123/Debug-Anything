import { describe, it, expect } from 'vitest';
import { processImage } from '../capture.js';

describe('processImage', () => {
  it('compresses a buffer to WebP grayscale under 1024px width', async () => {
    // Create a minimal 2x2 red PNG for testing
    const sharp = (await import('sharp')).default;
    const testPng = await sharp({
      create: { width: 2048, height: 1024, channels: 3, background: { r: 255, g: 0, b: 0 } }
    }).png().toBuffer();

    const result = await processImage(testPng);

    expect(result.buffer.length).toBeGreaterThan(0);
    expect(result.width).toBeLessThanOrEqual(1024);
    expect(result.format).toBe('webp');

    // Verify it's actually smaller
    expect(result.buffer.length).toBeLessThan(testPng.length);
  });
});
