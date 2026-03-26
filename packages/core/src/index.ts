#!/usr/bin/env node
import { getProcessedLogs } from './log-buffer.js';
import { captureScreen } from './capture.js';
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
