# C-EXT Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build C-EXT, a Claude Code plugin that gives Claude sensory access to mobile emulators, native desktop apps, and background terminal logs via three slash commands.

**Architecture:** Skill + TypeScript Monolith Package. Skills (SKILL.md) orchestrate, `packages/core` handles all capture/processing. SessionStart hook spawns a background log daemon. SessionEnd hook cleans it up.

**Tech Stack:** TypeScript (ESM), node-pty, screenshot-desktop, sharp, vitest

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `.claude-plugin/plugin.json`
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `.gitignore`

**Step 1: Initialize root package.json**

```json
{
  "name": "c-ext",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "cd packages/core && npm run build",
    "test": "cd packages/core && npx vitest run"
  }
}
```

**Step 2: Create plugin manifest**

`.claude-plugin/plugin.json`:
```json
{
  "name": "c-ext",
  "description": "Sensory expansion for Claude: mobile emulators, native apps, and background terminal logs",
  "version": "0.1.0"
}
```

**Step 3: Create core package.json**

`packages/core/package.json`:
```json
{
  "name": "@c-ext/core",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "bin": {
    "c-ext": "dist/index.js"
  },
  "scripts": {
    "build": "tsc",
    "test": "vitest run"
  },
  "dependencies": {
    "node-pty": "^1.0.0",
    "screenshot-desktop": "^1.15.0",
    "sharp": "^0.33.0",
    "strip-ansi": "^7.1.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "typescript": "^5.7.0",
    "vitest": "^3.1.0"
  }
}
```

**Step 4: Create tsconfig.json**

`packages/core/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "lib": ["ES2022"],
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "sourceMap": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

**Step 5: Create .gitignore**

```
node_modules/
dist/
.c-ext/
*.webp
```

**Step 6: Install dependencies**

Run: `cd packages/core && npm install`

**Step 7: Commit**

```bash
git init && git add -A && git commit -m "feat: scaffold c-ext plugin project"
```

---

### Task 2: Circular Buffer Data Structure

**Files:**
- Create: `packages/core/src/circular-buffer.ts`
- Create: `packages/core/src/__tests__/circular-buffer.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/circular-buffer.test.ts`:
```typescript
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
```

**Step 2: Run test to verify it fails**

Run: `cd packages/core && npx vitest run src/__tests__/circular-buffer.test.ts`
Expected: FAIL - module not found

**Step 3: Write minimal implementation**

`packages/core/src/circular-buffer.ts`:
```typescript
export class CircularBuffer {
  private buffer: string[] = [];
  private totalSize = 0;
  private readonly capacity: number;

  constructor(capacityBytes: number) {
    this.capacity = capacityBytes;
  }

  write(data: string): void {
    this.buffer.push(data);
    this.totalSize += data.length;
    while (this.totalSize > this.capacity && this.buffer.length > 1) {
      const removed = this.buffer.shift()!;
      this.totalSize -= removed.length;
    }
    if (this.totalSize > this.capacity && this.buffer.length === 1) {
      const overflow = this.totalSize - this.capacity;
      this.buffer[0] = this.buffer[0].slice(overflow);
      this.totalSize = this.capacity;
    }
  }

  read(): string {
    return this.buffer.join('');
  }

  clear(): void {
    this.buffer = [];
    this.totalSize = 0;
  }

  get size(): number {
    return this.totalSize;
  }
}
```

**Step 4: Run test to verify it passes**

Run: `cd packages/core && npx vitest run src/__tests__/circular-buffer.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add CircularBuffer data structure with tests"
```

---

### Task 3: ANSI Stripping & Loop Collapsing

**Files:**
- Create: `packages/core/src/ansi-strip.ts`
- Create: `packages/core/src/__tests__/ansi-strip.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/ansi-strip.test.ts`:
```typescript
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
```

**Step 2: Run test to verify it fails**

Run: `cd packages/core && npx vitest run src/__tests__/ansi-strip.test.ts`
Expected: FAIL

**Step 3: Write minimal implementation**

`packages/core/src/ansi-strip.ts`:
```typescript
const ANSI_REGEX = /[\x1b\x9b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nq-uy=><~]/g;

export function stripAnsi(input: string): string {
  return input.replace(ANSI_REGEX, '');
}

export function collapseLoops(input: string, threshold = 3): string {
  const lines = input.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    let count = 1;
    while (i + count < lines.length && lines[i + count] === lines[i]) {
      count++;
    }
    result.push(lines[i]);
    if (count > threshold) {
      result.push(`[... ${count - 1} more identical lines omitted ...]`);
    } else {
      for (let j = 1; j < count; j++) {
        result.push(lines[i]);
      }
    }
    i += count;
  }

  return result.join('\n');
}
```

**Step 4: Run test to verify it passes**

Run: `cd packages/core && npx vitest run src/__tests__/ansi-strip.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add ANSI stripping and loop collapsing"
```

---

### Task 4: Log Buffer Daemon

**Files:**
- Create: `packages/core/src/log-buffer.ts`
- Create: `packages/core/src/log-daemon.ts` (standalone entry point)

**Step 1: Write log-buffer.ts**

Core module that manages the circular buffer + IPC via a temp file.

`packages/core/src/log-buffer.ts`:
```typescript
import { CircularBuffer } from './circular-buffer.js';
import { stripAnsi, collapseLoops } from './ansi-strip.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

const BUFFER_CAPACITY = 64 * 1024; // 64KB
const TEMP_DIR = path.join(os.homedir(), '.c-ext', 'temp');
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
```

**Step 2: Write log-daemon.ts (standalone process)**

`packages/core/src/log-daemon.ts`:
```typescript
#!/usr/bin/env node
/**
 * Log Daemon - spawned by SessionStart hook.
 * Uses node-pty to create a hidden PTY that captures terminal output
 * into a circular buffer, flushing to disk periodically.
 *
 * Usage: node log-daemon.js [shell]
 *
 * Since we can't tap into Claude Code's own PTY, this daemon listens
 * on a named pipe / unix socket. The hook script pipes Claude's stdout
 * through a tee-like mechanism, or alternatively, this daemon monitors
 * a log file that Claude Code writes to.
 *
 * For MVP: reads from stdin (hook pipes data in) and also watches
 * a configurable log source.
 */
import { createLogBuffer, flushBufferToDisk, writePid, removePid, ensureTempDir } from './log-buffer.js';
import * as process from 'node:process';

const buffer = createLogBuffer();
let flushInterval: ReturnType<typeof setInterval>;

function start(): void {
  ensureTempDir();
  writePid(process.pid);

  // Flush buffer to disk every 2 seconds
  flushInterval = setInterval(() => {
    flushBufferToDisk(buffer);
  }, 2000);

  // Read from stdin (piped from hook or tee)
  process.stdin.setEncoding('utf-8');
  process.stdin.on('data', (chunk: string) => {
    buffer.write(chunk);
  });

  process.stdin.on('end', () => {
    shutdown();
  });

  // Handle graceful shutdown
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

function shutdown(): void {
  clearInterval(flushInterval);
  flushBufferToDisk(buffer);
  removePid();
  process.exit(0);
}

start();
```

**Step 3: Build and verify**

Run: `cd packages/core && npx tsc`
Expected: Compiles without errors

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add log buffer daemon with disk persistence"
```

---

### Task 5: Hooks (SessionStart + SessionEnd)

**Files:**
- Create: `hooks/hooks.json`
- Create: `hooks/run-hook.cmd` (polyglot wrapper)
- Create: `hooks/session-start` (bash script)
- Create: `hooks/session-end` (bash script)

**Step 1: Create hooks.json**

`hooks/hooks.json`:
```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume",
        "hooks": [
          {
            "type": "command",
            "command": "'${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd' session-start",
            "async": true,
            "timeout": 10
          }
        ]
      }
    ],
    "SessionEnd": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "'${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd' session-end",
            "async": true,
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

**Step 2: Create polyglot run-hook.cmd**

Copy the superpowers pattern from `C:\Users\Administrator\.claude\plugins\cache\claude-plugins-official\superpowers\4.3.1\hooks\run-hook.cmd` — same polyglot bash/cmd wrapper.

**Step 3: Create session-start hook**

`hooks/session-start`:
```bash
#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
CORE_DIST="${PLUGIN_ROOT}/packages/core/dist"
TEMP_DIR="${HOME}/.c-ext/temp"

mkdir -p "${TEMP_DIR}"

# Check if daemon is already running
if [ -f "${TEMP_DIR}/daemon.pid" ]; then
  PID=$(cat "${TEMP_DIR}/daemon.pid")
  if kill -0 "$PID" 2>/dev/null; then
    # Daemon already running, just inject context
    cat <<EOF
{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "<c-ext-status>Log daemon running (PID ${PID}). Commands available: /repair-snap, /repair-log, /repair-view</c-ext-status>"
  }
}
EOF
    exit 0
  fi
fi

# Start the log daemon in background
if [ -f "${CORE_DIST}/log-daemon.js" ]; then
  nohup node "${CORE_DIST}/log-daemon.js" < /dev/null > /dev/null 2>&1 &
  DAEMON_PID=$!
  echo "${DAEMON_PID}" > "${TEMP_DIR}/daemon.pid"
fi

cat <<EOF
{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "<c-ext-status>C-EXT plugin active. Log daemon started. Commands: /repair-snap, /repair-log, /repair-view</c-ext-status>"
  }
}
EOF

exit 0
```

**Step 4: Create session-end hook**

`hooks/session-end`:
```bash
#!/usr/bin/env bash
TEMP_DIR="${HOME}/.c-ext/temp"

if [ -f "${TEMP_DIR}/daemon.pid" ]; then
  PID=$(cat "${TEMP_DIR}/daemon.pid")
  kill "$PID" 2>/dev/null || true
  rm -f "${TEMP_DIR}/daemon.pid"
fi

exit 0
```

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add SessionStart/SessionEnd hooks for log daemon lifecycle"
```

---

### Task 6: Screenshot Capture Pipeline

**Files:**
- Create: `packages/core/src/capture.ts`
- Create: `packages/core/src/__tests__/capture.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/capture.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { processImage } from '../capture.js';
import * as fs from 'node:fs';
import * as path from 'node:path';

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
```

**Step 2: Run test to verify it fails**

Run: `cd packages/core && npx vitest run src/__tests__/capture.test.ts`
Expected: FAIL

**Step 3: Write minimal implementation**

`packages/core/src/capture.ts`:
```typescript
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
```

**Step 4: Run test to verify it passes**

Run: `cd packages/core && npx vitest run src/__tests__/capture.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add screenshot capture with sharp WebP compression"
```

---

### Task 7: Cache & Fingerprinting

**Files:**
- Create: `packages/core/src/cache.ts`
- Create: `packages/core/src/fingerprint.ts`
- Create: `packages/core/src/__tests__/fingerprint.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/fingerprint.test.ts`:
```typescript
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
```

**Step 2: Run test to verify it fails**

Run: `cd packages/core && npx vitest run src/__tests__/fingerprint.test.ts`
Expected: FAIL

**Step 3: Write fingerprint.ts**

`packages/core/src/fingerprint.ts`:
```typescript
export type Priority = 'log' | 'image' | 'both';

const ERROR_PATTERNS = [
  /exit\s*code\s*[1-9]/i,
  /\bError\b/,
  /\bException\b/,
  /\bSIGSEGV\b/,
  /\bSIGABRT\b/,
  /\bfatal\b/i,
  /\bpanic\b/i,
  /\bcrash\b/i,
  /\bECONNREFUSED\b/,
  /\bENOENT\b/,
];

const UI_PATTERNS = [
  /\boverflow\b/i,
  /\brender\b/i,
  /\blayout\b/i,
  /\bUI\b/,
  /\bdisplay\b/i,
  /\bvisual\b/i,
  /\bpixel\b/i,
];

export function detectPriority(logContent: string): Priority {
  const hasError = ERROR_PATTERNS.some(p => p.test(logContent));
  const hasUI = UI_PATTERNS.some(p => p.test(logContent));

  if (hasError && hasUI) return 'both';
  if (hasError) return 'log';
  if (hasUI) return 'image';
  return 'both'; // default: send everything
}
```

**Step 4: Write cache.ts**

`packages/core/src/cache.ts`:
```typescript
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
```

**Step 5: Run tests to verify they pass**

Run: `cd packages/core && npx vitest run`
Expected: ALL PASS

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: add crash fingerprinting and state caching"
```

---

### Task 8: CLI Entry Point (index.ts)

**Files:**
- Create: `packages/core/src/index.ts`

**Step 1: Write index.ts**

`packages/core/src/index.ts`:
```typescript
#!/usr/bin/env node
import { getProcessedLogs, readBufferFromDisk } from './log-buffer.js';
import { captureScreen, processImage } from './capture.js';
import { detectPriority } from './fingerprint.js';
import { hashLog, hashImage, loadLastHashes, saveHashes, hasChanged } from './cache.js';

type Command = 'repair-snap' | 'repair-log' | 'repair-view';

async function repairLog(): Promise<string> {
  const logs = getProcessedLogs();
  if (!logs) {
    return '<diagnostic_log>\n<status>No logs captured. Log daemon may not be running.</status>\n</diagnostic_log>';
  }

  const currentHash = hashLog(logs);
  const lastHashes = loadLastHashes();

  if (lastHashes && !hasChanged(currentHash, lastHashes.logHash)) {
    return '<diagnostic_log>\n<status>Terminal log has not changed since last capture. Last 5 lines:</status>\n<logs>' +
      logs.split('\n').slice(-5).join('\n') +
      '</logs>\n</diagnostic_log>';
  }

  saveHashes({ logHash: currentHash, imageHash: lastHashes?.imageHash ?? '' });
  return `<diagnostic_log>\n<logs>\n${logs}\n</logs>\n</diagnostic_log>`;
}

async function repairView(): Promise<string> {
  try {
    const image = await captureScreen();
    const currentHash = hashImage(image.buffer);
    const lastHashes = loadLastHashes();

    if (lastHashes && !hasChanged(currentHash, lastHashes.imageHash)) {
      return '<diagnostic_view>\n<status>Simulator UI has not visually changed since last capture. Skipping image.</status>\n</diagnostic_view>';
    }

    saveHashes({ logHash: lastHashes?.logHash ?? '', imageHash: currentHash });
    return `<diagnostic_view>\n<image format="webp" width="${image.width}" height="${image.height}">\n${image.base64}\n</image>\n</diagnostic_view>`;
  } catch (err) {
    return `<diagnostic_view>\n<error>Screenshot capture failed: ${err instanceof Error ? err.message : String(err)}</error>\n</diagnostic_view>`;
  }
}

async function repairSnap(): Promise<string> {
  const logs = getProcessedLogs();
  const priority = detectPriority(logs);

  const parts: string[] = ['<diagnostic_snapshot>'];
  parts.push(`<priority>${priority}</priority>`);

  if (priority === 'log' || priority === 'both') {
    const logXml = await repairLog();
    parts.push(logXml);
  }

  if (priority === 'image' || priority === 'both') {
    const viewXml = await repairView();
    parts.push(viewXml);
  }

  parts.push('</diagnostic_snapshot>');
  return parts.join('\n');
}

async function main(): Promise<void> {
  const command = process.argv[2] as Command;

  let output: string;
  switch (command) {
    case 'repair-log':
      output = await repairLog();
      break;
    case 'repair-view':
      output = await repairView();
      break;
    case 'repair-snap':
      output = await repairSnap();
      break;
    default:
      console.error(`Unknown command: ${command}. Use: repair-snap, repair-log, repair-view`);
      process.exit(1);
  }

  process.stdout.write(output);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
```

**Step 2: Build**

Run: `cd packages/core && npx tsc`
Expected: Compiles without errors

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add CLI entry point with repair-snap/log/view commands"
```

---

### Task 9: Skills (SKILL.md files)

**Files:**
- Create: `skills/repair-snap/SKILL.md`
- Create: `skills/repair-log/SKILL.md`
- Create: `skills/repair-view/SKILL.md`

**Step 1: Create /repair-snap skill**

`skills/repair-snap/SKILL.md`:
```markdown
---
name: repair-snap
description: Use when debugging cross-boundary crashes where both backend logs and native UI state are needed. Captures terminal logs and simulator screenshot with smart prioritization.
---

# /repair-snap — Full-Stack Crash Scene

Run the C-EXT core package to capture both terminal logs and a native simulator screenshot. The tool auto-prioritizes log vs image based on crash fingerprinting.

## Execution

Run this command via Bash:

```bash
node "${CLAUDE_PLUGIN_ROOT}/packages/core/dist/index.js" repair-snap
```

The output is XML-formatted diagnostic data. Read it directly as context for your analysis. Use the `<priority>` tag to understand what the tool thinks is most relevant.

## When to Use

- App crashes where you need both backend trace and UI state
- Cross-boundary issues (API failure causing mobile white screen)
- When unsure whether the bug is backend or frontend
```

**Step 2: Create /repair-log skill**

`skills/repair-log/SKILL.md`:
```markdown
---
name: repair-log
description: Use when debugging backend logic errors, network timeouts, silent crashes, or when terminal output from the last 30-60 seconds is needed.
---

# /repair-log — Terminal Time-Machine

Run the C-EXT core package to extract the last 30-60 seconds of background terminal output. ANSI codes are stripped and repeating lines are collapsed.

## Execution

Run this command via Bash:

```bash
node "${CLAUDE_PLUGIN_ROOT}/packages/core/dist/index.js" repair-log
```

The output is XML-formatted terminal logs. Read it directly as context.

## When to Use

- Backend logic errors or exceptions
- Network timeouts or anti-scraping blocks
- Silent native SIGSEGV/SIGABRT crashes
- When the UI hasn't changed but something broke underneath
```

**Step 3: Create /repair-view skill**

`skills/repair-view/SKILL.md`:
```markdown
---
name: repair-view
description: Use when debugging native UI rendering issues, mobile emulator visual bugs, or OS-level dialogs that Claude's /chrome tool cannot see.
---

# /repair-view — Native Simulator Capture

Run the C-EXT core package to capture and compress a screenshot of the native simulator or desktop app. Image is resized to max 1024px width, converted to grayscale WebP for token efficiency.

## Execution

Run this command via Bash:

```bash
node "${CLAUDE_PLUGIN_ROOT}/packages/core/dist/index.js" repair-view
```

The output is XML with a base64-encoded WebP image. Read it directly as context.

## When to Use

- Native mobile emulator rendering bugs
- OS-level permission dialogs (GPS, camera, etc.)
- Visual layout issues in non-web environments
- Anything the /chrome tool can't see
```

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add skill definitions for repair-snap, repair-log, repair-view"
```

---

### Task 10: Build, Verify & Final Commit

**Step 1: Full build**

Run: `cd packages/core && npm run build`
Expected: Compiles without errors

**Step 2: Run all tests**

Run: `cd packages/core && npx vitest run`
Expected: ALL PASS

**Step 3: Manual smoke test**

Run: `node packages/core/dist/index.js repair-log`
Expected: XML output (empty logs if daemon not running)

**Step 4: Final commit**

```bash
git add -A && git commit -m "feat: c-ext v0.1.0 - complete plugin with skills, hooks, and core package"
```
