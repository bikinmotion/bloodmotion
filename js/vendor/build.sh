#!/bin/sh
# Builds js/jsc.c, the glue to JavaScriptCore, into js/vendor/lib/libkjs.a. Only needed after a change to jsc.c or swap.h. TO names another folder for the library. On macOS the engine and its headers are the system's, and stack.c becomes a library next to it.
set -e
cd "$(dirname "$0")"; to=${TO:-lib}; mkdir -p "$to"; rm -f "$to/libkjs.a"
from=-Ijsc/include; [ "$(uname)" != Darwin ] || from=-mmacosx-version-min=15.0
${CC:-clang} -std=gnu11 -O2 $from -c ../jsc.c -o "$to/jsc.o"
ar rcs "$to/libkjs.a" "$to/jsc.o"; rm "$to/jsc.o"
[ "$(uname)" != Darwin ] || ${CC:-clang} -std=gnu11 -O2 $from -dynamiclib -install_name @rpath/libkstack.dylib -o lib/libkstack.dylib ../stack.c
