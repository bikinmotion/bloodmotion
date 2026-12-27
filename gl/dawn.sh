#!/bin/bash
# gl/dawn.sh [folder]: builds gl/driver/libwebgpu_dawn.so, the library that Chrome has for WebGPU, from the revision that Chrome 158.0.8127.107 was built from. It takes its sources (1.2 GB) into the folder,
# out/dawn if none is given, and needs 2 minutes on 28 threads. Asks for git, python3 with jinja2, cmake, ninja, clang and lld, on Ubuntu 24.04:
#   apt-get install git python3-jinja2 cmake ninja-build clang lld
# When HyperFrames moves to another Chrome, take the revision of Dawn from the DEPS of that Chrome. The numbers of its words may change with it: they come from the header, which this puts into gl/include/dawn.
set -e; REV=e522a029d42b98403ca6d1979e8c6607ed61b12a; here=$(cd "$(dirname "$0")" && pwd); at=${1:-$here/../out/dawn}; mkdir -p "$at/source"; at=$(cd "$at" && pwd); cd "$at/source"
[ -d .git ] || { git init -q; git remote add origin https://dawn.googlesource.com/dawn; }
git fetch -q --depth 1 origin $REV; git checkout -q FETCH_HEAD; python3 tools/fetch_dawn_dependencies.py > "$at/sources.log" 2>&1
# Only Vulkan, only programs in WGSL, and nothing asked of the machine but libc. The names of folders stay out, so that everybody gets the same file.
short="-ffile-prefix-map=$at/source/= -ffile-prefix-map=$at/build/="; off() { for n in "$@"; do printf -- '-D%s=OFF ' "$n"; done; }
cmake -S . -B "$at/build" -GNinja -DCMAKE_BUILD_TYPE=Release -DCMAKE_C_COMPILER=clang -DCMAKE_CXX_COMPILER=clang++ -DCMAKE_C_FLAGS="$short" -DCMAKE_CXX_FLAGS="$short" -DCMAKE_SHARED_LINKER_FLAGS="-static-libstdc++ -static-libgcc -Wl,--gc-sections" -DDAWN_BUILD_MONOLITHIC_LIBRARY=SHARED -DDAWN_ENABLE_VULKAN=ON \
  $(off DAWN_ENABLE_DESKTOP_GL DAWN_ENABLE_OPENGLES DAWN_ENABLE_NULL DAWN_USE_X11 DAWN_USE_WAYLAND DAWN_USE_GLFW DAWN_BUILD_SAMPLES DAWN_BUILD_TESTS DAWN_BUILD_BENCHMARKS DAWN_ENABLE_INSTALL DAWN_ENABLE_SPIRV_VALIDATION DAWN_FORCE_SYSTEM_COMPONENT_LOAD \
    TINT_BUILD_TESTS TINT_BUILD_CMD_TOOLS TINT_BUILD_BENCHMARKS TINT_ENABLE_INSTALL TINT_BUILD_SPV_READER TINT_BUILD_GLSL_WRITER TINT_BUILD_HLSL_WRITER TINT_BUILD_MSL_WRITER TINT_BUILD_GLSL_VALIDATOR) > "$at/cmake.log"
ninja -C "$at/build" webgpu_dawn > "$at/ninja.log"
strip -o "$here/driver/libwebgpu_dawn.so" "$(find "$at/build" -name libwebgpu_dawn.so | head -1)"; chmod 755 "$here/driver/libwebgpu_dawn.so"
for f in webgpu.h dawn_version.h; do cp "$(find "$at/build/gen/include" include -path "*dawn/$f" | head -1)" "$here/include/dawn/$f"; done
cp LICENSE "$here/driver/licences/Dawn.txt"; cp third_party/abseil-cpp/LICENSE "$here/driver/licences/Abseil.txt"
readelf -d "$here/driver/libwebgpu_dawn.so" | grep NEEDED; ls -l "$here/driver/libwebgpu_dawn.so"
