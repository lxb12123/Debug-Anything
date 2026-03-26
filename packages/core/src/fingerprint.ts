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
