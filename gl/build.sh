#!/bin/sh
# Builds gl.c into gl/lib/libkgl.a and turns webgl.js into a Blood constant. Run it after every change to either. The headers of EGL and GLES are in include/, neither library is linked.
set -e
cd "$(dirname "$0")"; mkdir -p lib
case "$(uname -sm)" in *x86_64) for=-mavx2;; Darwin*) for=-mmacosx-version-min=15.0;; *) for=;; esac
${CC:-clang} -std=gnu11 -O2 $for -Iinclude -c gl.c -o lib/gl.o
rm -f lib/libkgl.a; ar rcs lib/libkgl.a lib/gl.o; rm lib/gl.o
python3 -I - <<'P'
esc = lambda t: t.replace('\\', '\\\\').replace('"', '\\"').replace('$', '$$').replace('\n', '\\n').replace('\t', '\\t').replace('\r', '')
open('webgl.blood', 'w').write('namespace kilat.gl\n\n/// Made by build.sh from webgl.js.\npub const WEBGL: str = "' + esc(open('webgl.js').read()) + '"\n')
P
