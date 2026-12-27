#!/bin/sh
# Builds gl.c into gl/lib/libkgl.a and turns webgl.js and webgpu.js into Blood constants. Run it after every change to one of them. The headers of EGL, GLES and Dawn are in include/, none of these libraries is linked.
set -e
cd "$(dirname "$0")"; mkdir -p lib
case "$(uname -sm)" in *x86_64) for=-mavx2;; Darwin*) for=-mmacosx-version-min=15.0;; *) for=;; esac
${CC:-clang} -std=gnu11 -O2 $for -Iinclude -c gl.c -o lib/gl.o
rm -f lib/libkgl.a; ar rcs lib/libkgl.a lib/gl.o; rm lib/gl.o
python3 -I -X utf8 - <<'P'
esc = lambda t: t.replace('\\', '\\\\').replace('"', '\\"').replace('$', '$$').replace('\n', '\\n').replace('\t', '\\t').replace('\r', '')
for name in 'webgl', 'webgpu': open(name + '.blood', 'w').write('namespace kilat.gl\n\n/// Made by build.sh from ' + name + '.js.\npub const ' + name.upper() + ': str = "' + esc(open(name + '.js').read()) + '"\n')
P
