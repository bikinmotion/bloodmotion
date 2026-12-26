# Changes

## 0.2.0

bloodmotion now runs on Linux (x86-64 and arm64), on macOS with Apple silicon, and on Windows through WSL2.

- One line installs it: `curl -fsSL https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.sh | sh`. On Windows, in PowerShell: `irm https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1 | iex`.
- A skill for coding agents, in `skills/bloodmotion/SKILL.md`.
- `doctor` gives its hints for the system it runs on.
- The licence is Apache-2.0.

Not there yet: pages with WebGL on macOS, Macs with an Intel processor, and a Windows program without WSL2.

## 0.1.0

The first version, for Ubuntu 24.04 on x86-64.
