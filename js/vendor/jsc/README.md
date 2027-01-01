# Where JavaScriptCore comes from

`libjavascriptcoregtk-4.1.so` is the library of Ubuntu 24.04, unchanged. It is part of WebKitGTK 2.52.6 and stands under LGPL-2.1 and BSD, see `LICENSE`. The program links it at run time, so anyone can put another build in its place.

| | x86-64, in git | arm64, fetched by `tools/host` |
|---|---|---|
| Package | `libjavascriptcoregtk-4.1-0_2.52.6-0ubuntu0.24.04.2_amd64.deb` | `libjavascriptcoregtk-4.1-0_2.52.6-0ubuntu0.24.04.1_arm64.deb` |
| SHA-256 of the package | `ef4483cc2a26f0f9a432eb784a927f45a6f9efa5b48e9e1d187ffa8361a845f4` | `936ed381c7cfa24ee753c01da8c4bc539e8911d696c95e2bc9ded98e44cd47ca` |
| SHA-256 of the library | `7680387a7a21be714af213be55ce718b740c8a4813a5ec40be11f53d57eb78ce` | |
| Source | [webkit2gtk 2.52.6-0ubuntu0.24.04.2](https://launchpad.net/ubuntu/+source/webkit2gtk/2.52.6-0ubuntu0.24.04.2) | [webkit2gtk 2.52.6-0ubuntu0.24.04.1](https://launchpad.net/ubuntu/+source/webkit2gtk/2.52.6-0ubuntu0.24.04.1) |

The packages lie at `https://launchpad.net/ubuntu/+archive/primary/+files/<package>`. To check the library in git:

```sh
curl -fsSLO https://launchpad.net/ubuntu/+archive/primary/+files/libjavascriptcoregtk-4.1-0_2.52.6-0ubuntu0.24.04.2_amd64.deb
dpkg-deb -x libjavascriptcoregtk-4.1-0_2.52.6-0ubuntu0.24.04.2_amd64.deb x
sha256sum x/usr/lib/x86_64-linux-gnu/libjavascriptcoregtk-4.1.so.0 js/vendor/jsc/libjavascriptcoregtk-4.1.so
```

The archive for older Linux (`tools/older`) has the library of Ubuntu 22.04 in its place, also unchanged: WebKitGTK 2.50.4, package `libjavascriptcoregtk-4.1-0_2.50.4-0ubuntu0.22.04.1_amd64.deb`, source [webkit2gtk 2.50.4-0ubuntu0.22.04.1](https://launchpad.net/ubuntu/+source/webkit2gtk/2.50.4-0ubuntu0.22.04.1). Its checksum stands in `js/vendor/older.sha256`, with those of the other packages that archive is made from.
