# bloodmotion

Copyright 2026 Ginanjar Noviawan. Licensed under the Apache License, Version 2.0, see `LICENSE`.

# Parts made by others

| Part | Where | Licence |
|---|---|---|
| HyperFrames 0.10.69 browser runtime: color grading, motion blur, timeline seeking, the tween queue. The page scripts and rules of its `check` command | `hf/` | Apache-2.0, HeyGen |
| The way `sound/mp3.blood` reads MP3 follows minimp3 by lieff | `sound/` | CC0 1.0 |
| The WebGL driver: ANGLE, SwiftShader and the Vulkan loader, built by `gl/driver.py` from the sources of Chrome 158 with the changes that stand there, for Windows by `.github/workflows/driver.yml` | `gl/driver/` | BSD 3-Clause (ANGLE), Apache-2.0 (the other two), more in `gl/driver/licences/` |
| SPIRV-Tools by The Khronos Group, the copy that SwiftShader brings, inside `libexact.so`, which `gl/exact/build.sh` makes with the headers of SPIR-V and Vulkan | `gl/driver/card/` | Apache-2.0 (SPIRV-Tools, Vulkan headers), MIT (SPIR-V headers) |
| Dawn, the WebGPU library of Chrome 158, built by `gl/dawn.sh`, with Abseil inside, and its headers | `gl/driver/libwebgpu_dawn.so`, `gl/include/dawn/` | BSD 3-Clause (Dawn), Apache-2.0 (Abseil), see `gl/driver/licences/` |
| Hinting in `font/hint*.blood` follows `skrifa` 0.48 of Fontations, which follows the auto-hinter and the CFF engine of FreeType. Portions of this software are copyright © The FreeType Project (www.freetype.org). All rights reserved | `font/` | Apache-2.0 (skrifa, also MIT), FreeType Licence, see `font/FTL.TXT` |
| Sine, cosine, tangent and angle in `geom/libm.blood` follow the C library that Chrome calls: `sinf` and `cosf` of Arm's optimized routines, copyright © Arm Limited, and `tanf` and `atan2f` of fdlibm. Copyright © 1993 by Sun Microsystems, Inc. All rights reserved. Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved | `geom/` | MIT (Arm), the notice at the left (Sun) |
| JavaScriptCore from WebKitGTK 4.1 (2.52.6), the unchanged library of Ubuntu 24.04, linked at run time. The archive for older Linux has the one of Ubuntu 22.04 (2.50.4). `js/vendor/jsc/README.md` names the packages, their checksums and their source | `js/vendor/jsc/` | LGPL-2.1 and BSD, see `js/vendor/jsc/LICENSE` |
| JavaScriptCore for Windows out of the build 2417 of WebKit that Playwright makes, unchanged, with ICU 77, LibreSSL and the C++ runtime of Microsoft that lie beside it there. `tools/host` fetches it | the `.dll` files beside `bloodmotion.exe` | LGPL-2.1 and BSD, see `js/vendor/jsc/LICENSE`, and `js/vendor/windows/licences/`. The runtime under the terms of Visual Studio for files that may be passed on |
| BusyBox for Windows (busybox-w32 by Ron Yorston, FRP-6354-g5f09fb446), unchanged. The program starts it as a program of its own, to run its commands. Its source is https://github.com/rmyorston/busybox-w32 at commit 5f09fb446adf81d005f0aad9dc47eca19ac3b74c | `media/vendor/busybox.exe` | GPL-2.0, see `media/vendor/busybox-LICENSE.txt` |
| The headers of EGL and OpenGL ES by the Khronos Group | `gl/include/` | MIT and Apache-2.0 |
| Fonts: Archivo Black, EB Garamond, IBM Plex Mono, Inter, JetBrains Mono, Lato, League Gothic, Montserrat, Nunito, Open Sans, Oswald, Outfit, Playfair Display, Poppins, Roboto, Source Code Pro, Space Mono, Noto Color Emoji by Google. Plus Jakarta Sans and Unbounded in the test pages, and parts of Aref Ruqaa (© The Aref Ruqaa Project Authors) and Gulzar (© The Gulzar Project Authors) | `fonts/`, `tests/pages/` | SIL Open Font License 1.1, Roboto and Open Sans also Apache-2.0 in older releases |

The rasterizer follows the published behaviour of Skia and Blink so that pictures match Chrome. It is written from scratch in Blood.

The code tables in `sound/tables.blood` are the numbers of ISO/IEC 11172-3 and 14496-3, read out of the sources of minimp3 and FFmpeg. The AAC encoder is written from scratch.

This program starts `ffmpeg` and `ffprobe` as separate programs. They are not part of it.

Used by the test pages only: `tests/clips/assets/gsap.min.js` is GSAP 3 under the GSAP standard licence, `tests/pages/lib/lottie.min.js` is lottie-web 5.13.0 (MIT, Airbnb), `tests/pages/lib/anime.js` is Anime.js 4.5.0 (MIT, Julian Garnier).

The logo in `docs/sponsors` belongs to kenari (https://kenari.id) and is not under the licence of this repository.
