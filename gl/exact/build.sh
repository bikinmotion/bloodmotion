#!/bin/sh
# Builds the layer that every shader passes on its way to a graphics card (exact.cpp, layer.c) into gl/driver/card. Run it after a change to one of them, on Ubuntu 24.04 on x86-64, and
# commit what it makes. Needs git, cmake, make, gcc and g++. SPIRV-Tools and the headers of SPIR-V and Vulkan are fetched once, into ~/.cache/bloodmotion-build/spirv.
set -e
cd "$(dirname "$0")"; to=../driver/card; from=$HOME/.cache/bloodmotion-build/spirv; mkdir -p "$from" $to
[ "$(uname -sm)" = "Linux x86_64" ] || { echo "Chrome's driver is only there for Linux on x86-64, and so is this"; exit 1; }
get() { # get <name> <address> <revision> <folders in it...>
  at=$from/$1; url=$2; rev=$3; shift 3
  [ "$(git -C "$at" rev-parse HEAD 2>/dev/null)" != "$rev" ] || return 0
  rm -rf "$at"; git init -q "$at"; git -C "$at" remote add origin "$url"; git -C "$at" sparse-checkout set "$@"
  git -C "$at" fetch -q --depth 1 --filter=blob:none origin "$rev"; git -C "$at" checkout -q FETCH_HEAD
}
# SwiftShader brings its own copy of spirv-opt, which is not the one of ANGLE: a newer one joins (a * 2.) * (b * 3.) to (a * b) * 6. The revision is the one that ANGLE in driver.py names in its DEPS.
get swift https://swiftshader.googlesource.com/SwiftShader cddb5c91b23ff70a1f607ea31610aa0d7f4b5ad5 third_party/SPIRV-Tools third_party/SPIRV-Headers
get vulkan https://github.com/KhronosGroup/Vulkan-Headers 29f979ee5aa58b7b005f805ea8df7a855c39ff37 include
tools=$from/swift/third_party/SPIRV-Tools; headers=$from/swift/third_party/SPIRV-Headers
flags="-O2 -fPIC -fvisibility=hidden -ffunction-sections -fdata-sections"
[ -f "$from/swift/made/source/opt/libSPIRV-Tools-opt.a" ] || {
  cmake -S "$tools" -B "$from/swift/made" -DCMAKE_BUILD_TYPE=Release -DSPIRV-Headers_SOURCE_DIR="$headers" -DSPIRV_SKIP_TESTS=ON -DSPIRV_SKIP_EXECUTABLES=ON -DSPIRV_WERROR=OFF \
    -DCMAKE_CXX_FLAGS="$flags" -DCMAKE_C_FLAGS="$flags" > /dev/null
  cmake --build "$from/swift/made" --target SPIRV-Tools-opt -j "$(nproc)" > /dev/null; }
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
gcc $flags -Wall -Wextra -I"$from/vulkan/include" -c layer.c -o "$work/layer.o"
g++ $flags -std=c++17 -Wall -Wextra -I"$tools/include" -I"$headers/include" -c exact.cpp -o "$work/exact.o"
# It lives in a process with the libraries of a driver, which may bring a SPIRV-Tools of their own. So it shows nothing but the door for the loader, and brings its part of the C++ library.
echo '{ global: vkNegotiateLoaderLayerInterfaceVersion; local: *; };' > "$work/shown"
g++ -shared -o $to/libexact.so "$work/layer.o" "$work/exact.o" "$from/swift/made/source/opt/libSPIRV-Tools-opt.a" "$from/swift/made/source/libSPIRV-Tools.a" -static-libstdc++ -static-libgcc \
  -Wl,--version-script="$work/shown" -Wl,-Bsymbolic -Wl,--gc-sections -Wl,-z,relro,-z,now -Wl,--build-id=none -s
cat > $to/exact.json <<'J'
{
  "file_format_version": "1.1.2",
  "layer": {
    "name": "VK_LAYER_BLOODMOTION_exact",
    "type": "GLOBAL",
    "library_path": "./libexact.so",
    "api_version": "1.3.296",
    "implementation_version": "1",
    "description": "Shaders come out as on SwiftShader"
  }
}
J
cp "$tools/LICENSE" ../driver/licences/SPIRV-Tools.txt
ls -l $to
