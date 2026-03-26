# C-EXT Plugin Design

## Overview
C-EXT is a Claude Code plugin ("Sensory Expansion") that gives Claude eyes and ears into environments its built-in tools can't reach: Mobile Emulators, Native Desktop Apps, and Background Terminal Logs.

## Architecture
Skill + TypeScript Package (Monolith). Skills orchestrate, `packages/core` handles all data capture/processing.

## Commands
| Command | Role | Priority Logic |
|---------|------|---------------|
| `/repair-snap` | Full-stack crash scene | Fingerprint: log vs image vs both |
| `/repair-log` | Terminal time-machine | Last 30-60s of TTY output |
| `/repair-view` | Native simulator capture | Screenshot + grayscale WebP |

## Project Structure
```
c-ext/
├── .claude-plugin/plugin.json
├── hooks/
│   ├── hooks.json
│   └── start-log-daemon.ts
├── skills/
│   ├── repair-snap/SKILL.md
│   ├── repair-log/SKILL.md
│   └── repair-view/SKILL.md
├── packages/core/src/
│   ├── log-buffer.ts
│   ├── capture.ts
│   ├── ansi-strip.ts
│   ├── fingerprint.ts
│   ├── cache.ts
│   └── index.ts
└── package.json
```

## Key Components

### Log Buffer Daemon
- SessionStart hook spawns detached background process
- node-pty creates hidden PTY mirroring terminal output
- Circular buffer (~64KB) keeps last ~60s
- Writes to `.c-ext/temp/log-buffer.raw`
- PID tracked in `.c-ext/temp/daemon.pid`

### Screenshot Capture
- screenshot-desktop + sharp pipeline
- Resize max 1024px → grayscale → WebP
- Saved to `.c-ext/temp/last-capture.webp`

### Crash Fingerprinting
- Scans buffer for error patterns (exit codes, Exception, SIGSEGV)
- Scans for UI keywords (overflow, render, layout)
- Returns priority: "log" | "image" | "both"

### State Cache
- SHA-256 hash of last screenshot + log snippet
- Dedup: unchanged state → lightweight text note

### Data Injection
- XML format: `<diagnostic_snapshot>` wrapping log/image data
- Skills output XML to stdout for Claude context injection
