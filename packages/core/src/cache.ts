import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { TEMP_DIR, ensureTempDir } from './log-buffer.js';

const HASH_FILE = path.join(TEMP_DIR, 'last-hash.json');

interface CacheState {
  logHash: string;
  imageHash: string;
}

function sha256(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function hashLog(content: string): string {
  return sha256(content);
}

export function hashImage(buffer: Buffer): string {
  return sha256(buffer);
}

export function loadLastHashes(): CacheState | null {
  try {
    return JSON.parse(fs.readFileSync(HASH_FILE, 'utf-8'));
  } catch {
    return null;
  }
}

export function saveHashes(state: CacheState): void {
  ensureTempDir();
  fs.writeFileSync(HASH_FILE, JSON.stringify(state), 'utf-8');
}

export function hasChanged(newHash: string, oldHash: string | undefined): boolean {
  return newHash !== oldHash;
}
