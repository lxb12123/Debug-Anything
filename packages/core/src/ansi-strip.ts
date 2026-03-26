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
