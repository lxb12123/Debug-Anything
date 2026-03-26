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
