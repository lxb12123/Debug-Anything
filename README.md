# Debug Anything

**Fix Claude Code's blind spots — see emulators, native apps, and terminal logs.**

Claude Code can't see your iOS Simulator, your Android emulator, your Electron app, or what just scrolled past in your terminal. Debug Anything fixes that with three slash commands.

## Commands

| Command | What it does |
|---------|-------------|
| `/repair-snap` | Full-stack crash scene — captures both terminal logs and a native screenshot, auto-prioritizes based on crash fingerprinting |
| `/repair-log` | Terminal time-machine — last 30-60s of background terminal output, ANSI-stripped and loop-collapsed |
| `/repair-view` | Native simulator capture — screenshot resized to 1024px, grayscale WebP for token efficiency |

## Install

```bash
claude plugin add debug-anything
```

Or clone and install manually:

```bash
git clone https://github.com/anthropics/debug-anything.git
cd debug-anything
cd packages/core && npm install && npm run build
claude plugin add /path/to/debug-anything
```

## How It Works

```
┌─────────────────────────────────────────────────────┐
│                   Claude Code                       │
│                                                     │
│   /repair-snap    /repair-log    /repair-view       │
│        │               │              │             │
│        └───────────┬───┘──────────────┘             │
│                    ▼                                │
│          ┌─────────────────┐                        │
│          │  Debug Anything │                        │
│          │     Core        │                        │
│          └────┬───────┬────┘                        │
│               │       │                             │
│          ┌────▼──┐ ┌──▼─────────┐                   │
│          │ sharp │ │ screenshot- │                   │
│          │ (WebP)│ │ desktop     │                   │
│          └───────┘ └────────────┘                   │
└─────────────────────────────────────────────────────┘
         ▲                              ▲
         │                              │
    Log Daemon                    Native Screen
  (background PTY,              (iOS Sim, Android
   circular buffer)              Emu, Desktop App)
```

**Log Daemon** — A background process spawned on session start. It captures terminal output into a 64KB circular buffer and flushes to disk every 2 seconds. On session end, the daemon is cleaned up automatically.

**Screenshot Pipeline** — Captures the native screen via `screenshot-desktop`, resizes to max 1024px width, converts to grayscale WebP at 70% quality. Optimized for minimal token usage.

**Crash Fingerprinting** — Scans log content for error patterns (`Error`, `SIGSEGV`, `exit code 1`, etc.) and UI patterns (`overflow`, `render`, `layout`, etc.) to auto-prioritize whether `/repair-snap` should emphasize logs, screenshots, or both.

**State Cache** — SHA-256 hashes of the last log and screenshot. If nothing changed, you get a lightweight "no change" message instead of redundant data.

## Use Cases

- **Mobile app crashes** — See the simulator screen + stack trace together
- **White screen of death** — Is it a JS error? A native crash? Now you can check both
- **Silent failures** — Background process died 30 seconds ago? `/repair-log` has it
- **OS-level dialogs** — Permission prompts, system alerts that Claude's browser tools can't see
- **Layout bugs** — Native rendering issues in emulators

## Project Structure

```
debug-anything/
├── .claude-plugin/plugin.json    # Plugin manifest
├── hooks/
│   ├── hooks.json                # SessionStart/End hook config
│   ├── run-hook.cmd              # Cross-platform bash/cmd wrapper
│   ├── session-start             # Spawns log daemon
│   └── session-end               # Kills log daemon
├── skills/
│   ├── repair-snap/SKILL.md      # /repair-snap command
│   ├── repair-log/SKILL.md       # /repair-log command
│   └── repair-view/SKILL.md      # /repair-view command
├── packages/core/src/
│   ├── index.ts                  # CLI entry point
│   ├── circular-buffer.ts        # Fixed-size ring buffer
│   ├── ansi-strip.ts             # ANSI removal + loop collapsing
│   ├── log-buffer.ts             # Buffer management + disk I/O
│   ├── log-daemon.ts             # Background log capture process
│   ├── capture.ts                # Screenshot + sharp pipeline
│   ├── fingerprint.ts            # Crash type detection
│   └── cache.ts                  # SHA-256 dedup cache
└── package.json
```

## Development

```bash
# Install dependencies
cd packages/core && npm install

# Build
npm run build

# Run tests
npm test

# Smoke test
node packages/core/dist/index.js repair-log
```

## Requirements

- Node.js 18+
- Claude Code with plugin support
- For screenshots: a display server (works on macOS, Windows, Linux with X11)

## License

MIT
