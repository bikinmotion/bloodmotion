#!/bin/bash
# install.sh: what a new user does, on a machine that has nothing of ours: the installer, doctor, a film. FROM names a folder with the files of a release, as file://..., in place of the newest one.
set -e
if command -v apt-get > /dev/null && [ "$(id -u)" = 0 ]; then apt-get update -q > /dev/null; apt-get install -qy --no-install-recommends curl ca-certificates ffmpeg > /dev/null
elif command -v dnf > /dev/null; then dnf install -qy ffmpeg-free awk diffutils > /dev/null
elif command -v pacman > /dev/null; then pacman -Syu --noconfirm --needed ffmpeg > /dev/null
elif command -v brew > /dev/null && ! command -v ffmpeg > /dev/null; then HOMEBREW_NO_AUTO_UPDATE=1 brew install -q ffmpeg; fi
here=$(cd "$(dirname "$0")/.." && pwd); t=$(mktemp -d)
[ -z "$FROM" ] || { export BLOODMOTION_FROM=$FROM; BLOODMOTION_VERSION=$(sed -n 's/^pub const VERSION: str = "\(.*\)"$/\1/p' "$here/app/doctor.blood"); export BLOODMOTION_VERSION; }
# The shell reads it from its input, as with the pipe of the README, but only once all of it is here: a pipe hides that curl failed.
curl -fsSL -o "$t/install.sh" "${FROM:-https://github.com/bikinmotion/bloodmotion/releases/latest/download}/install.sh"; sh < "$t/install.sh"
export PATH=$HOME/.local/bin:$PATH
bloodmotion doctor || true
cp -r "$here/tests/export/page" "$t/page"; cd "$t"
bloodmotion render page/ -o film.mp4 --format mp4 --quality draft; bloodmotion render page/ -o film.webm --format webm || [ -f /etc/fedora-release ]
bloodmotion render page/ -o film.mov --format mov --quality draft
n=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 film.mp4 | tr -d ,); [ "$n" = 24 ] || { echo "$n frames, wanted 24"; exit 1; }
# ffmpeg before 6.1 counts time in another way when it joins these two.
for f in film.webm film.mov; do [ ! -e $f ] || { s=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f); [ "${s%0000}" = 0.80 ] || { echo "$f lasts $s s, wanted 0.8"; exit 1; }; }; done
bloodmotion snapshot page/ --at 0.5 --no-end -o shots; echo "installed and rendered on $(uname -sm)"
