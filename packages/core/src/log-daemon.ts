#!/usr/bin/env node
/**
 * Log Daemon - spawned by SessionStart hook.
 * Reads from stdin and stores in a circular buffer, flushing to disk periodically.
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
