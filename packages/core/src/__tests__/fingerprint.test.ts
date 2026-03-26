import { describe, it, expect } from 'vitest';
import { detectPriority } from '../fingerprint.js';

describe('detectPriority', () => {
  it('returns "log" when error keywords found', () => {
    expect(detectPriority('Error: ECONNREFUSED\nexit code 1')).toBe('log');
  });

  it('returns "image" when UI keywords found', () => {
    expect(detectPriority('overflow detected in render loop')).toBe('image');
  });

  it('returns "both" when both types found', () => {
    expect(detectPriority('Error in UI render overflow')).toBe('both');
  });

  it('returns "both" when no keywords found', () => {
    expect(detectPriority('normal log output')).toBe('both');
  });
});
