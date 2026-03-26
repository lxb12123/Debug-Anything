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
