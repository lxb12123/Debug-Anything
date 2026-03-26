import { CircularBuffer } from './circular-buffer.js';
import { stripAnsi, collapseLoops } from './ansi-strip.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

const BUFFER_CAPACITY = 64 * 1024; // 64KB
const TEMP_DIR = path.join(os.homedir(), '.debug-anything', 'temp');
const BUFFER_FILE = path.join(TEMP_DIR, 'log-buffer.raw');
const PID_FILE = path.join(TEMP_DIR, 'daemon.pid');

export function ensureTempDir(): void {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

export function createLogBuffer(): CircularBuffer {
  return new CircularBuffer(BUFFER_CAPACITY);
}

export function flushBufferToDisk(buffer: CircularBuffer): void {
  ensureTempDir();
  fs.writeFileSync(BUFFER_FILE, buffer.read(), 'utf-8');
}

export function readBufferFromDisk(): string {
  try {
    return fs.readFileSync(BUFFER_FILE, 'utf-8');
  } catch {
    return '';
  }
}

export function getProcessedLogs(): string {
  const raw = readBufferFromDisk();
  if (!raw) return '';
  return collapseLoops(stripAnsi(raw));
}

export function writePid(pid: number): void {
  ensureTempDir();
  fs.writeFileSync(PID_FILE, String(pid), 'utf-8');
}

export function readPid(): number | null {
  try {
    return parseInt(fs.readFileSync(PID_FILE, 'utf-8'), 10);
  } catch {
    return null;
  }
}

export function removePid(): void {
  try { fs.unlinkSync(PID_FILE); } catch { /* noop */ }
}

export { TEMP_DIR, BUFFER_FILE, PID_FILE };
