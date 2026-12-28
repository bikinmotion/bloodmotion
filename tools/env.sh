# env.sh: what every tool needs. Source it from a script in tools/.
TOP=$(cd "$(dirname "$0")/.." && pwd)
SUITE=${SUITE:-/opt/judge}
# Blood hands each checkout to the version that its workspace.blood pins, out of ~/.blood/toolchains.
export PATH=${BLOOD_HOME:-$HOME/.blood}/bin:$PATH
# Blood refuses a build store inside the checkout and never frees the one it picks outside. This one lies next to a link to its checkout, so tools/build can tell when the checkout is gone.
STORE=$HOME/.cache/bloodmotion-build/${TOP//\//_}; export BLOOD_DB=$STORE/db
# Git Bash has paths of its own (/c/x, /tmp), which only it knows. The tools hand theirs to other programs too, so they take the ones of Windows.
case "$(uname -s)" in MINGW* | MSYS*) win=1; TOP=$(cygpath -m "$TOP"); mktemp() { cygpath -m "$(command mktemp "$@")"; };; *) win=;; esac; export win
[ -n "$win" ] || [ "$STORE/top" -ef "$TOP" ] || { mkdir -p "$STORE"; ln -sfn "$TOP" "$STORE/top"; }
# The program looks for JavaScriptCore and for the WebGL driver in lib/ next to itself. Blood refuses links inside a package, so the folder is made here.
# Git Bash copies what it should link, and Windows looks for libraries beside the program (tools/host brings them).
mkdir -p "$TOP/out/lib"; if [ -n "$win" ]; then
  [ -e "$TOP/out/lib/busybox.exe" ] || cp "$TOP/media/vendor/busybox.exe" "$TOP/out/lib/"; cp -ru "$TOP/gl/driver/windows/." "$TOP/out/lib/gl"; [ -e "$TOP/out/JavaScriptCore.dll" ] || cp "$TOP"/js/vendor/windows/dll/*.dll "$TOP/out/" 2> /dev/null
else ln -sf ../../js/vendor/jsc/libjavascriptcoregtk-4.1.so "$TOP/out/lib/libjavascriptcoregtk-4.1.so.0"; ln -sfn ../../gl/driver "$TOP/out/lib/gl"; fi
[ -n "$win" ] || export LD_LIBRARY_PATH=$TOP/out/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
# Unit tests lie elsewhere, so on Windows they are told where the shell is.
[ -z "$win" ] || export BM_SHELL=$TOP/out/lib/busybox.exe
# Unit tests are programs of their own, somewhere else. BM_GL_FROM=system draws WebGL with the driver of the machine.
export BM_GL_FROM=${BM_GL_FROM-$TOP/gl/driver${win:+/windows}}
# Chrome's pictures of real productions. They show the operator's own films, so they stay out of git.
export REF=${REF:-$SUITE/bloodmotion-refs}
# HyperFrames and puppeteer-core. Only the judge uses them.
export HF=${HF:-$SUITE/blood-engine/bench/node_modules}
export CHROME=${CHROME:-/opt/judge/chrome-headless-shell}

# The version of the program. The package.blood of each package repeats it, and tools/check says when one does not.
version() { sed -n 's/^pub const VERSION: str = "\(.*\)"$/\1/p' "$TOP/app/doctor.blood"; }

# slot <kind> <n> <command...>: runs the command once one of n places for that kind of work is free on this machine.
slot() {
  local kind=$1 n=$2 i r; shift 2
  command -v flock > /dev/null || { "$@"; return; }
  while :; do
    i=0; while [ $i -lt $n ]; do
      exec 9>/tmp/bloodmotion-$kind-$i.lock
      if flock -n 9; then "$@" 9>&-; r=$?; exec 9>&-; return $r; fi
      i=$((i+1))
    done; sleep 2
  done
}
