import { describe, it, expect } from 'vitest';
import { stripAnsi, collapseLoops } from '../ansi-strip.js';

describe('stripAnsi', () => {
  it('removes ANSI color codes', () => {
    expect(stripAnsi('\x1b[31mError\x1b[0m')).toBe('Error');
  });

  it('removes cursor movement codes', () => {
    expect(stripAnsi('\x1b[2J\x1b[HHello')).toBe('Hello');
  });

  it('passes through plain text', () => {
    expect(stripAnsi('plain text')).toBe('plain text');
  });
});

describe('collapseLoops', () => {
  it('collapses 3+ identical consecutive lines', () => {
    const input = 'line A\nline B\nline B\nline B\nline B\nline C';
    const result = collapseLoops(input);
    expect(result).toContain('line B');
    expect(result).toContain('[... 3 more identical lines omitted ...]');
    expect(result).toContain('line C');
  });

  it('leaves non-repeating lines untouched', () => {
    const input = 'line A\nline B\nline C';
    expect(collapseLoops(input)).toBe(input);
  });

  it('collapses multiple separate groups', () => {
    const input = 'A\nB\nB\nB\nB\nC\nD\nD\nD\nD';
    const result = collapseLoops(input);
    expect(result).toContain('[... 3 more identical lines omitted ...]');
  });
});
