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
