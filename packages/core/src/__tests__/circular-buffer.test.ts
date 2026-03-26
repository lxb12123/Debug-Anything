import { describe, it, expect } from 'vitest';
import { CircularBuffer } from '../circular-buffer.js';

describe('CircularBuffer', () => {
  it('stores and retrieves data within capacity', () => {
    const buf = new CircularBuffer(64);
    buf.write('hello');
    expect(buf.read()).toBe('hello');
  });

  it('overwrites oldest data when full', () => {
    const buf = new CircularBuffer(10);
    buf.write('1234567890');
    buf.write('ABC');
    const result = buf.read();
    expect(result).toBe('4567890ABC');
  });

  it('returns empty string when empty', () => {
    const buf = new CircularBuffer(64);
    expect(buf.read()).toBe('');
  });

  it('tracks byte size correctly', () => {
    const buf = new CircularBuffer(100);
    buf.write('hello');
    expect(buf.size).toBe(5);
  });

  it('clears the buffer', () => {
    const buf = new CircularBuffer(64);
    buf.write('data');
    buf.clear();
    expect(buf.read()).toBe('');
    expect(buf.size).toBe(0);
  });
});
