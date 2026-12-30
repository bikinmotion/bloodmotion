#!/bin/sh
# Installs bloodmotion for this user, on Linux (x86-64, arm64) and macOS (Apple silicon):
#   curl -fsSL https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.sh | sh
# BLOODMOTION_VERSION=0.5.0 takes that version, BLOODMOTION_HOME and BLOODMOTION_BIN name other folders. Running it again updates.
set -eu
main() {
  repo=https://github.com/bikinmotion/bloodmotion
  home=${BLOODMOTION_HOME:-$HOME/.local/share/bloodmotion}; bin=${BLOODMOTION_BIN:-$HOME/.local/bin}
  case "$(uname -sm)" in
    "Linux x86_64") kind=linux-x86_64;;
    "Linux aarch64" | "Linux arm64") kind=linux-arm64;;
    "Darwin arm64") kind=macos-arm64;;
    "Darwin x86_64") stop "Macs with an Intel processor are not supported.";;
    *) stop "there is no program for $(uname -sm). On Windows use install.ps1 in PowerShell.";;
  esac
  case $kind in
    linux-*) libc=$(getconf GNU_LIBC_VERSION 2> /dev/null | cut -d' ' -f2) || libc=
      [ -n "$libc" ] || stop "this Linux has no glibc (Alpine, for example). Ubuntu 22.04, Debian 12 and Fedora 36 or newer work on x86-64."
      if [ "$kind" = linux-x86_64 ]; then
        newer "$libc" 2.35 || stop "glibc $libc is too old, 2.35 is needed: Ubuntu 22.04, Debian 12, Fedora 36 or newer."
        # A second archive for older systems and for processors without AVX2. It draws the same pictures and takes a little longer.
        newer "$libc" 2.39 && grep -qw avx2 /proc/cpuinfo || kind=linux-x86_64-older
      else newer "$libc" 2.39 || stop "glibc $libc is too old, 2.39 is needed on arm64: Ubuntu 24.04, Debian 13, Fedora 40 or newer."; fi;;
    macos-*) newer "$(sw_vers -productVersion)" 15.0 || stop "macOS 15 or newer is needed.";;
  esac
  v=${BLOODMOTION_VERSION:-}; v=${v#v}
  if [ -z "$v" ]; then v=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "$repo/releases/latest"); v=${v##*/v}; fi
  from=${BLOODMOTION_FROM:-$repo/releases/download/v$v}; file=bloodmotion-$v-$kind.tar.gz
  mkdir -p "$home" "$bin"; t=$(mktemp -d "$home/.new-XXXXXX"); trap 'rm -rf "$t"' EXIT
  echo "bloodmotion $v for $kind"
  curl -fL --progress-bar -o "$t/$file" "$from/$file" || stop "$file could not be fetched.$([ $kind != linux-x86_64-older ] || echo " Versions up to 0.5.0 need glibc 2.39 and AVX2.")"; curl -fsSL -o "$t/SHA256SUMS" "$from/SHA256SUMS"
  want=$(awk -v f="$file" '$2 == f { print $1 }' "$t/SHA256SUMS")
  got=$( (command -v sha256sum > /dev/null && sha256sum "$t/$file" || shasum -a 256 "$t/$file") | cut -d' ' -f1)
  [ -n "$want" ] && [ "$got" = "$want" ] || stop "the checksum of $file is wrong, nothing was installed."
  tar -xzf "$t/$file" -C "$t"; "$t/bloodmotion/bloodmotion" --version > /dev/null || stop "the program does not start on this machine, nothing was installed."
  [ ! -e "$home/$v" ] || rm -rf "${home:?}/$v"
  mv "$t/bloodmotion" "$home/$v"; ln -sfn "$home/$v/bloodmotion" "$bin/bloodmotion"
  echo "installed: $bin/bloodmotion"
  case ":$PATH:" in *":$bin:"*) ;; *) echo "Add it to your PATH: export PATH=\"$bin:\$PATH\"";; esac
  if ! command -v ffmpeg > /dev/null; then case $kind in macos-*) echo "ffmpeg is missing: brew install ffmpeg";; *) echo "ffmpeg is missing. On Ubuntu and Debian: sudo apt install ffmpeg";; esac; fi
  echo "Try: bloodmotion doctor"
}
stop() { echo "bloodmotion: $1" >&2; exit 1; }
# newer <a> <b>: is version a at least b?
newer() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -t. -k1,1n -k2,2n | head -1)" = "$2" ]; }
main
