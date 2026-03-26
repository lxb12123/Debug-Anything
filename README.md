<h1 align="center">Debug Anything</h1>

<p align="center">
  <strong>Fix Claude Code's blind spots — see emulators, native apps, and terminal logs.</strong>
</p>

<p align="center">
  <a href="#-quick-start"><img src="https://img.shields.io/badge/Quick_Start-blue?style=for-the-badge" alt="Quick Start" /></a>
  <a href="https://github.com/anthropics/debug-anything/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License: MIT" /></a>
  <a href="https://docs.anthropic.com/en/docs/claude-code"><img src="https://img.shields.io/badge/Claude_Code-Plugin-8A2BE2?style=for-the-badge" alt="Claude Code Plugin" /></a>
</p>

<p align="center">
  <img src="assets/hero.svg" alt="Debug Anything — Fix Claude Code's blind spots" width="800" />
</p>

---

> [!TIP]
> Three commands. Zero config. Just install and start debugging what Claude couldn't see before.

**Your app just crashed in the iOS Simulator. Claude has no idea what happened.**

It can't see the emulator screen. It can't read what scrolled past in your terminal 30 seconds ago. It can't tell if that white screen is a JS error or a native SIGSEGV. You're stuck copy-pasting screenshots and logs manually.

**Debug Anything gives Claude eyes and ears beyond the terminal** — a background log daemon captures everything, a screenshot pipeline grabs native UIs, and crash fingerprinting tells Claude exactly where to look.

---

## 🤔 Why?

Claude Code is powerful, but it's blind to anything outside its own terminal. That means:

- **Mobile emulators** — iOS Simulator, Android Emulator? Invisible.
- **Native desktop apps** — Electron, Qt, SwiftUI? Can't see them.
- **Terminal history** — That stack trace from 30 seconds ago? Gone.
- **OS-level dialogs** — Permission prompts, system alerts? Completely hidden.

Debug Anything fixes all of this with three slash commands and a background daemon that runs automatically.

---

## 🎯 Who is this for?

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>📱 Mobile Developers</h3>
      <p>Debugging React Native, Flutter, or native iOS/Android? Claude can now see your simulator screen and correlate it with crash logs automatically.</p>
    </td>
    <td width="33%" valign="top">
      <h3>🖥️ Desktop App Developers</h3>
      <p>Building with Electron, Tauri, or native frameworks? Claude sees OS-level dialogs, permission prompts, and rendering issues that browser tools miss.</p>
    </td>
    <td width="33%" valign="top">
      <h3>🔥 Anyone Debugging Crashes</h3>
      <p>Silent failures, background process deaths, terminal output that scrolled away — <code>/repair-log</code> is a time machine for your terminal.</p>
    </td>
  </tr>
</table>

---

## 🚀 Quick Start

### 1. Install the plugin

```bash
claude plugin add debug-anything
```

### 2. Start debugging

```bash
# Full-stack crash scene (logs + screenshot, auto-prioritized)
/repair-snap

# Last 30-60s of terminal output, cleaned up
/repair-log

# Native screenshot, optimized for Claude
/repair-view
```

That's it. The log daemon starts automatically when Claude Code launches.

---

## ✨ Commands

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>📸 /repair-snap</h3>
      <p><strong>Full-Stack Crash Scene</strong></p>
      <p>Captures both terminal logs and a native screenshot. Crash fingerprinting auto-detects whether the bug is backend, frontend, or both — and prioritizes accordingly.</p>
    </td>
    <td width="33%" valign="top">
      <h3>📜 /repair-log</h3>
      <p><strong>Terminal Time-Machine</strong></p>
      <p>Retrieves the last 30-60 seconds of background terminal output. ANSI codes stripped, repeating lines collapsed. Catches silent crashes, network errors, and exit codes.</p>
    </td>
    <td width="33%" valign="top">
      <h3>👁️ /repair-view</h3>
      <p><strong>Native Simulator Capture</strong></p>
      <p>Screenshots the native screen, resizes to max 1024px, converts to grayscale WebP. Token-efficient — Claude sees the UI without burning your context window.</p>
    </td>
  </tr>
</table>

---

## 🔧 Under the Hood

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Claude Code                        │
│                                                         │
│    /repair-snap      /repair-log      /repair-view      │
│         │                 │                │            │
│         └────────────┬────┘────────────────┘            │
│                      ▼                                  │
│            ┌───────────────────┐                        │
│            │  Debug Anything   │                        │
│            │      Core         │                        │
│            └──┬──────────┬────┘                         │
│               │          │                              │
│          ┌────▼───┐  ┌───▼──────────┐                   │
│          │ sharp   │  │ screenshot-  │                   │
│          │ (WebP)  │  │ desktop      │                   │
│          └─────────┘  └─────────────┘                   │
└─────────────────────────────────────────────────────────┘
          ▲                                ▲
          │                                │
     Log Daemon                      Native Screen
   (background PTY,               (iOS Sim, Android
    circular buffer)                Emu, Desktop App)
```

### Key Components

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔄 Log Daemon</h3>
      <p>Background process spawned on session start. Captures terminal output into a 64KB circular buffer, flushes to disk every 2s. Cleaned up automatically on session end.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📷 Screenshot Pipeline</h3>
      <p>Captures native screen via <code>screenshot-desktop</code>, resizes to max 1024px width, converts to grayscale WebP at 70% quality. Optimized for minimal token usage.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔍 Crash Fingerprinting</h3>
      <p>Scans logs for error patterns (<code>Error</code>, <code>SIGSEGV</code>, <code>exit code 1</code>) and UI patterns (<code>overflow</code>, <code>render</code>, <code>layout</code>). Auto-prioritizes log vs screenshot vs both.</p>
    </td>
    <td width="50%" valign="top">
      <h3>💾 State Cache</h3>
      <p>SHA-256 hashes of last log and screenshot. Unchanged state returns a lightweight "no change" note instead of redundant data.</p>
    </td>
  </tr>
</table>

### Project Structure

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

### Tech Stack

TypeScript (ESM), sharp, screenshot-desktop, node-pty, vitest

---

## 🛠️ Development

```bash
# Install dependencies
cd packages/core && npm install

# Build
npm run build

# Run tests (16 tests across 4 suites)
npm test

# Smoke test
node packages/core/dist/index.js repair-log
```

### Requirements

- Node.js 18+
- Claude Code with plugin support
- For screenshots: a display server (macOS, Windows, Linux with X11)

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Run the tests (`cd packages/core && npm test`)
4. Commit your changes and open a pull request

Please open an issue first for major changes so we can discuss the approach.

---

<p align="center">
  <strong>Stop debugging blind. Start seeing everything.</strong>
</p>

## Star History

<a href="https://www.star-history.com/?repos=anthropics%2Fdebug-anything&type=Date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=anthropics/debug-anything&type=Date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=anthropics/debug-anything&type=Date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=anthropics/debug-anything&type=Date&legend=top-left" />
 </picture>
</a>

<p align="center">
  MIT License &copy; Debug Anything Contributors
</p>
