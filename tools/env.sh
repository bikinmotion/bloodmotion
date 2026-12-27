# env.sh: what every tool needs. Source it from a script in tools/.
TOP=$(cd "$(dirname "$0")/.." && pwd)
SUITE=${SUITE:-/opt/judge}
export PATH=${BLOOD_HOME:-$SUITE/engine-refs/blood-home}/bin:$PATH
# The program looks for JavaScriptCore and for the WebGL driver in lib/ next to itself. Blood refuses links inside a package, so the folder is made here.
mkdir -p "$TOP/out/lib"; ln -sf ../../js/vendor/jsc/libjavascriptcoregtk-4.1.so "$TOP/out/lib/libjavascriptcoregtk-4.1.so.0"; ln -sfn ../../gl/driver "$TOP/out/lib/gl"
export LD_LIBRARY_PATH=$TOP/out/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
# Unit tests are programs of their own, somewhere else. BM_GL_FROM=system draws WebGL with the driver of the machine.
export BM_GL_FROM=${BM_GL_FROM-$TOP/gl/driver}
# Chrome's pictures of real productions. They show the operator's own films, so they stay out of git.
export REF=${REF:-$SUITE/bloodmotion-refs}
# HyperFrames and puppeteer-core. Only the judge uses them.
export HF=${HF:-$SUITE/blood-engine/bench/node_modules}
export CHROME=${CHROME:-/opt/judge/chrome-headless-shell}

# The version of the program, which stands in one place only.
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
