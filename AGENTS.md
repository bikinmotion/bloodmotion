# AGENTS.md

bloodmotion renders HyperFrames pages (HTML, CSS, SVG, canvas, WebGL, GSAP, clips, sound) to film without Chrome. Two aims, in this order: **the same result as HyperFrames for any style**, then **as fast as possible**. Chrome and HyperFrames are only the judge in tests. They are never a runtime dependency.

The product is called bloodmotion. The packages keep their first name, `kilat.*`.

## Map

| Package | What it does |
|---|---|
| `geom` | paths and matrices, and the points of a letter as the font scaler cuts them (`letter`) |
| `font` | font files, shaping, outlines, system fonts |
| `gfx` | a list of drawing steps (`scene.blood`) to pixels, following Skia bit for bit where it can. `plan` turns steps into edges and clips, `walk` and `cover` find coverage, `box` that of upright boxes and their borders, `paint` draws in bands on every core, `tile` redraws only what changed, `keep` holds shadows and filtered layers across frames |
| `js` | JavaScriptCore as a coroutine: a script runs until it asks the host something |
| `gl` | WebGL (`gl.c`, `webgl.js`) on the driver Chrome uses, which lies in `gl/driver` and is built by `gl/driver.py`. `card.c` sends the same calls to a process that holds a graphics card, `exact/` rewrites the shaders so that a card works them out like that driver, and `trial.c` looks whether it does. WebGPU (`gpu.c`, `webgpu.js`) runs on Dawn, which `dawn.sh` builds, in a process of the same kind |
| `dom` | HTML, CSS, layout, SVG, canvas and the answers to scripts. `prelude.js` is the browser the page's scripts see and also the HyperFrames player. `layers.blood` copies how Chrome splits a page into composited layers, and `planes.blood` how it sorts and cuts the planes of a 3D scene. `letters.blood` places the text of an SVG, `dye.blood` reads colors, `refused.blood` knows which values count for nothing, and `said.blood` writes values for `getComputedStyle`. `prints.blood` keeps the pictures of elements that a canvas draws. `touch.blood` and the functions of `Page` that change a node (`put`, `write`, `words`, `dress`) are for programs that use a page as their interface, without scripts |

| `media` | video frames through FFmpeg. `mp4` reads the head of the usual MP4 files, so that ffprobe only starts for the others |
| `h264` | the encoder of drafts and the writer of MP4 files. `coder` decides what each block of 16 x 16 pixels is made of, `guess` predicts it from its neighbours or the picture before, `turn` is the transform and the quantiser, `cavlc`, `bits` and `tables` write the numbers down, `head` says what a decoder has to know first, `film` puts the pieces and the sound into a file |
| `sound` | the sound of a film: `fx` runs the chain and has the filters and level effects, `shape` saturation and bit crushing, `time` delay, chorus, phaser, pitch and reverb, `fold` convolution, `source` WAV files and other sampling rates, `mp3` its decoder, `mix` tracks and buses, `aac` the encoder, which also knows what a decoder makes of its frames, `deliver` true peak guard. `tables` holds the code tables of both formats. Only other file types and tracks with a changed speed still go through ffmpeg |
| `app` | the command line. `args` reads the words of `render`, `check` and `snapshot` with HyperFrames' meaning, `stage` opens a page for them, `render` starts the drawing processes and joins their pieces of 60 frames, `draw` is what one of those does, `rota` shares out the work between them, `crew` does the same for `check` and `snapshot` and watches over the memory, `shelf` keeps finished pieces for the next film, `codec` holds the ffmpeg settings per format, `vars` does variables and batches, `check`, `snapshot` and `doctor` are the commands of that name, `found` holds what the engine cannot do. `check.js` and `vars.js` are their scripts |
| `hf` | parts of the HyperFrames browser runtime that the engine runs as they are |

`dom` calls `font` and `gfx`. `font` and `gfx` know nothing about pages. Every file starts with a line that says what it holds, and facts about Chrome stand as comments next to the code that follows them.

## Tools

Run them from anywhere. They find their own checkout, so each git worktree has its own `out/`.

| Command | What it does | Time |
|---|---|---|
| `tools/check` | types and ownership | 10 s |
| `tools/build` | `out/bloodmotion`. What it keeps for the next build lies in `~/.cache/bloodmotion-build`, and goes with the checkout | 40 s from nothing |
| `tools/blood <word...>` | Blood itself, in the version of this checkout: `bench`, `profile`, `pkg` | |
| `tools/test [package...]` | unit tests | 1 min |
| `tools/pages [name...]` | the small pages of `tests/pages` against Chrome's stored pictures, and what moved against `tests/pages.txt`. A page says its moment in a comment, `<!-- at 1.5 -->`, and with `<!-- at 1.5 played -->` it goes there as a render does | 20 s |
| `tools/page <file> [t]` | one page in Chrome and here: difference per cell, and `out/page.png` | 10 s |
| `tools/score [name...]` | 70 real productions, 4 moments each, and what moved against `tests/score.txt` | 4 min for all |
| `tools/export` | `tests/export/page` in every format against HyperFrames' files in `tests/export/truth`: size, rate, length, pixel format, color tags, pictures, alpha. `tools/export truth` makes those files anew | 1 min |
| `tools/commands` | the words of the command line that the skills use, one by one | 2 min |
| `tools/again` | a film rendered again after changes (another word, a longer scene, another clip, damaged cache): only the changed frames are drawn, and the file has the same bytes as one made from nothing. And whether files from the web are asked for once | 1 min |
| `tools/ways [--from s] [--to s] <production or page>...` | whether a frame shows the same, whichever way the page got there. A render has many processes that jump, and nobody may see that | 10 s to 2 min |
| `tools/why <production or page> <frame>...` | which elements stand elsewhere in a frame that `tools/ways` found, and which tweens they have | 1 min |
| `tools/twice <production or page>...` | a film made with all processes and with three: every picture has to have the same bytes | 1 min |
| `tools/steady [--from s] [--to s] <production or page>...` | whether a frame has the same pixels when nothing is kept from the frames before it (`--anew`). It found two faults that no other test saw | 20 s a film |
| `tools/slow [--from s] [--to s] [--deep n] [--least share] <production>...` | what the scripts of a film cost, without any drawing: opening, first frame, later frames, the dearest seconds, the questions to the engine per frame and the tree of functions. | 20 s a film |
| `tools/costs [--again] [--each] <production or page>... [-- words of render]` | where the processor time of a render goes: encoding, decoding, probing, the engine, and inside the engine opening, scripts, drawing, planes | 10 s a film |
| `tools/drawn [--frames n] [--lines n] <production or page>...` | what the drawing of a film spends its time on, per kind of work (`--costs` of the program): tiles, filters by name, pictures, layers in 16 bits | 20 s a film |
| `tools/gl [--from s] [--to s] [--every n] <production or page>...` | what the WebGL of a film costs per frame, by kind of call and by program, with the size and the samples of what is drawn (`BM_GL=<file>` of the program, which also writes the shaders next to that file) | 20 s a film |
| `tools/alike [--every n] <other program> <production or page>...` | whether two programs draw the same pixels, every 7th frame, and what the drawing costs in both. For a change that should only be faster | 20 s a film |
| `tools/encoder <production or page>...` | our encoder against x264 on whole drafts, three rounds each: processor time, bytes, mean and lowest SSIM and PSNR | 80 s a film |
| `tools/exact [film.mp4...]` | whether every picture a decoder makes of our H.264 is the one the encoder reckoned with, on 72 made up clips. `SECOND=<program>` adds another decoder: ffmpeg forgives streams that others refuse | 1 min |
| `tools/card` | whether WebGL comes out the same when the process that holds the card draws it, and whether a film survives the end of that process. Without a card the software driver takes its place there. With one, its pictures are held against Chrome's | 30 s |
| `tools/crowd <production or page>...` | the same film with 1, 2, 4 and 8 processes: what grows with their number is done again by each. On 8 cores only the last of these opens the page once for all | 1 min a film |
| `tools/found [name...]` | what `check` says the engine cannot do, for the 70 productions | 5 min for all |
| `tools/package [folder]` | `dist/bloodmotion/`, the folder to ship, and with a folder the archive of a release | 5 s |
| `tools/older [folder]` | the second program for x86-64, for glibc from 2.35 on and processors without AVX2: builds it and puts it into `dist/bloodmotion/`. `tests/older` then says whether it keeps to that | 2 min |
| `tools/host` | makes a checkout fit for Linux on arm64, macOS or Windows: the C parts and, on arm64 and Windows, JavaScriptCore | 5 s |
| `tools/look <out.png> <name:k>...` | ours, Chrome and the difference for picture k of a production | 10 s |
| `tools/compare <ours.mp4> <hyperframes.mp4>` | pictures and sound of two films | 20 s |
| `tools/sound [effects, mixes, exact, clock] [name...]` | every sound effect against HyperFrames' own code in Chrome, small whole mixes against its stored sound (`exact`: before the encoder, needs `PCM=<folder>` from `--hf`), and how long a mix takes | 1 min |
| `tools/chrome rects <page> <t>` | every element whose box or matrix differs from Chrome's | 10 s |

A change to `dom/prelude.js`, `hf/` or `gl/webgl.js` has to be turned into Blood source: every tool runs `dom/build.sh`, and `gl/build.sh` is run by hand.

**To measure**, let two programs take turns on one quiet machine, three times at least, and compare the middle ones.

**The encoder.** A draft in h264 goes through `h264/` unless a bitrate, a cap or a distance of key frames is asked for. Everything else goes through x264. `BM_ENCODER=x264` turns our encoder and our MP4 writer off, so the two can be compared at any time. The bytes of a piece may not depend on who drew its frames: what the engine knows about unchanged tiles (`Raster.kept`) only saves looking, and a unit test holds that. After a change in `h264/` run `tools/exact`, and `tools/encoder` for what it does to time, size and looks. The numbers in `Taste` were weighed over ten films. Judge a change of them on films that took no part, and look at slow gradients too: SSIM of real films does not show bands. On 2026-12-26 five films took 2.1 times less processor time than x264, at 0.85 to 1.04 times its size.

**To see where time goes.** `BM_TIME=1 out/bloodmotion render ...` prints what each drawing process spent on opening, scripts, drawing, planes and handing over. `BM_SAMPLES=<file>` writes what JavaScriptCore's own profiler saw, and counts the questions that scripts ask the engine. `--sums` prints a checksum of every picture instead of writing it, `--dry` leaves the drawing out. For one function, `tools/blood bench` runs `pub fn bench_*(mut b: std.perf.Bencher) -> u64` of a package, and `tools/blood profile <function> --lines --release` says which lines are hot. Link-time optimisation brought nothing and a profile of real renders 0 to 10 %, so the build uses neither.

## How to change something

1. **Write a small page that shows the gap** and run `tools/page` on it. Chrome is right.
2. Find out what Chrome does and why. Read the numbers of many cells rather than guess from one picture. A rule found by trying is only a rule once it holds on a page made to break it. When pages cannot tell, read the source: `https://chromium.googlesource.com/chromium/src/+/refs/tags/158.0.8127.107/<path>?format=TEXT` gives a file in base64, and `DEPS` there names the revision of Skia. A page has to prove what the source says all the same.
3. Change the engine. Keep it simple, delete what the change makes needless.
4. Put the page into `tests/pages` under a name that says what it shows (`tools/pages --chrome <name>` makes the picture), and add its line to `tests/pages.txt`. Keep pages small: under 1000 px a side, one subject. No page or picture may come from a real production.
5. `tools/check`, `tools/build`, `tools/test`, `tools/pages`, `tools/score`. Nothing may fall. If a number falls for a good reason, say so in the commit message.
6. Commit. Update `tests/pages.txt` and `tests/score.txt` when their numbers changed.

`js/jsc.c` is linked from `js/vendor/lib/libkjs.a`, `gl/gl.c` with `gl/card.c` and `gl/trial.c` from `gl/lib/libkgl.a`. After a change run `sh js/vendor/build.sh` or `sh gl/build.sh`, or nothing changes and nothing says so. `sh gl/exact/build.sh` makes `gl/driver/card/libexact.so`. All three libraries are in git: commit them with their source.

A change that makes things faster also needs the same pictures with and without `--full`, which draws every frame from nothing.

## Platforms and releases

- Linux on x86-64 and arm64, macOS on Apple silicon and Windows on x86-64 are built from one source.
- **Windows.** `media/pipe.c`, `js/win.h`, `js/win_split.h` and `gl/win.h` hold what Windows does in its own way, and `media/place.blood` what a path looks like there. Inside the engine every path has `/`: what comes from outside goes through `kilat.media.tidy` first. Commands run in `lib/busybox.exe`, a shell with the usual tools, so they read the same everywhere. It has no `nice` and no `taskset`. What a command says as text goes through `kilat.media.words`, because ffprobe ends its lines with two characters there. A process cannot be copied, so every copy starts the program again, as on macOS. JavaScriptCore is a library out of Playwright's WebKit (`tools/host`), and `js/swap.h` tells Windows about the stack of a coroutine. The tools run in Git Bash.
- **Older Linux.** x86-64 has a second archive, `-older`, from the same source: `BLOOD_CPU=generic`, and a clang that sees only the packages of Ubuntu 22.04 in `js/vendor/older.sha256`, JavaScriptCore 2.50.4 among them. Never use a function of JavaScriptCore that this one lacks. `install.sh` picks the archive. The drivers of WebGPU and of graphics cards need glibc 2.38 and are passed over before that. qemu-user shows a processor without AVX2 only for `--sums`: the processes of a render start on the real one. An empty container has other fonts, so copy them before comparing pages.
- `js/jsc.c` holds what differs. macOS brings JavaScriptCore itself and asks other functions for the stack, so `js/stack.c` puts others in their place with `__interpose`. That has to be a library: macOS passes over it in the program itself. A copy of a process that used Apple's frameworks may not go on, so there every copy starts the program again (`begin_anew`), and `kgl_splits` says no.
- Commands for the shell have to work with the tools of macOS too: no `mv -t`, no `readlink -f`, no `/proc`. The program's own path comes from `kilat.js.program()`.
- `.github/workflows/build.yml` builds, tests the archive and installs it on empty machines. `ci.yml` runs it for `dev` and pull requests, `release.yml` for a new `VERSION` on `main`.
- `dev` and `main` only take pull requests whose check `gate` is green: the builds of all platforms, and zizmor over the workflows. Tags `v*` cannot be moved. Actions are held to a full commit, and Dependabot brings newer ones. `.github/SECURITY.md` says what a page may do and what counts as a hole, `.coderabbit.yaml` what CodeRabbit looks at.

## The report of what is not supported

`check`, `snapshot` and `render` say what a page asks for and the engine cannot do. A skill reads it to fall back to HyperFrames, so two things count: nothing that changes the picture goes unsaid, and nothing harmless makes noise.

`dom/audit.js` collects it, and **it asks the engine instead of keeping a list**. So most features leave the report by themselves on the build after they work:

- **CSS properties**: `dom/build.sh` reads the names from the match arms of `apply_early`, `apply`, `apply_text` and `put_back` in `style.blood` and from `is_svg_prop`. A property with an arm is known. If you handle one somewhere else, it stays on the report: give it an arm.
- **CSS values and functions**: `reads(prop, value)` in `dom/known.blood` sets the value on a bare style and compares it with a nonsense word. If both give the same style, the value is not understood. A reader that falls back to a default for words it does not know is what makes this work. Do not make it accept a value it does not draw.
- **At-rules, nesting, layers**: `TRY` in `audit.js` holds a tiny page per feature and the number it must give. A new at-rule needs one line there.
- **Elements**: known when a file in `dom/` other than `tree.blood` (the parser) and `page.blood` (the scripts) has the tag in quotes. **Filter steps**: any file of `dom/`.
- **Frames**: asked one by one. A frame that opened and has no scripts is `harmless` (only the hinting of its letters differs), one with scripts may differ, one that did not open is named with its address.
- **Gradient spaces**: known when the gradient differs from the one without the space.
- **Script functions**: a function in `prelude.js` whose body is empty or only returns a constant counts as a stand-in. Write a real body and it is gone. Its name must stand in the `stand(...)` lines to be watched at all.
- **HyperFrames hooks** (`hf-seek`, `__hfLottie` and so on): known when `prelude.js` names them.
- **Fonts and files**: asked at run time.

By hand are only `dom/chrome.json`, the names Chrome knows, what each property starts with and which ones are handed down (`node tools/names.mjs` makes it anew), and two tables in `audit.js`: `HARMLESS`, properties that never show in a film, and `PLAIN`, values that mean "nothing special".

The report cannot see a feature that the engine takes in and then draws wrong. That is a bug of the engine and needs a page in `tests/pages`. If a page asks for something the engine passes over and has a clean report, that is a bug of the report. Add the case to `tests/export/faults/unsupported.html`, whose findings stand in `tests/export/unsupported.txt`. When your feature works, take its line out of that file.

For quick work on the scripts without a build: `SCRIPTS=1 sh dom/build.sh` writes `out/audit.js` and `out/look.js`, and `BM_AUDIT=out/audit.js BM_LOOK=out/look.js out/bloodmotion check page.html` runs them.

## Rules

- One subject per branch, and a page in `tests/pages` for every change of the picture.
- Say what you measured, what you infer and what you guess. Give the command and the number. A result nobody can repeat does not count.
- Commit messages and comments: short plain sentences, no em dashes.

## Blood, the parts that surprise

Blood 0.0.25. Its documentation is at https://github.com/anomalyco/blood, and each version brings its own in `~/.blood/toolchains/v<version>/share/skill`.

**Another version of Blood.** `tools/blood toolchain install <version>`, write it into `workspace.blood` and its checksums into `.github/blood.sha256`, then `tools/blood pkg update`. The default of `~/.blood` has to stay at the oldest version that a checkout still names: it starts the others, and a newer one refuses older checkouts. Then compare whole films with `tools/alike` against a program of the old version. The sines of 0.0.23 and 0.0.24 are nearer to glibc's, which Chrome uses, and changed 101 of 9801 pictures by a few levels. `tools/score` saw none of them. If a page gets worse from that, look for a step that Skia does in another order: conic gradients had one that an old error of the sine had hidden (`conic-gradients-with-hard-stops`).

- The file starts with `namespace x`. There is no `use`, no `let mut`, no `/* */`. A plain `let` can be assigned again.
- `if x is .Some(v)`, `let .Some(v) = o else { return }`. `Vec.pop()` raises. `std.text.find` and `rfind` raise when nothing is found: `(try std.text.find(a, b)).ok()`.
- Signatures read `fn f(a: T, mut b: U, move c: V) -> R needs { Service } fails { Error }`. `needs` comes first. A needed service goes up the whole call chain.
- `f(x)?` hands an error on. `??` gives a fallback.
- `@derive(Copy, Eq)`. Cloning is automatic. Struct update puts `..old` last. A struct literal cannot stand in an `if` condition.
- Arithmetic stops the program on overflow. Use `@overflow(wrap)` where wrapping is meant. Number literals take a type: `1u8`, `0.5f32`. Convert with `.to_u32()` and so on.
- A `$` in a string is written `$$`. Names are unique in a whole namespace, across files.
- `if left { w.l } else { w.r }` as an argument copies the whole list. Write `w.l.view_of()` in both arms. This once made up 80 % of the AAC encoder.
- Closures are passed as literals, not stored. A `mut` argument must be a place, so bind it first: `let to = v.view_of_mut()`.
- Taking a struct apart moves it.
- `Thing { x: 1, ..g }` takes the owned parts of `g`, and 0.0.24 refuses that when `g` is only a view of something in a list. Set the fields in place instead: `l.things[i].x = 1`.
- `std.simd.u32x8.to_f32` and `i32x8.to_f32` go lane by lane through a called function, which made them the dearest line of several filters. Use `float8` (below 2^23), `float8_any` or `float8_signed` from `gfx/pixel.blood`.
- A small float prints with an exponent (`5.0e-4`), and ffmpeg reads another time in that. Times for ffmpeg go through `kilat.media.plain`.
- A failed assert does not show its values. `std.sys.Stdio.eprintln` before it, inside `provide { std.sys.Host }`, does.
- Threads: `std.tasks`. SIMD: `std.simd`. `BLOOD_THREADS=1` runs on one core, which makes profiles readable (`perf record -g`).
- Text to stderr with `std.sys.Stdio.eprintln`.

## How a film is made

- **Every frame has to come out as if the page had been played from its first frame**, because HyperFrames plays it. Drawing processes jump, so `stops` in `prelude.js` names the moments a jump may not leave out: where tweens begin, where SVG pivots change, where a page moves its own timelines. And a function that GSAP calls while a tween runs (`onUpdate`) draws what later tweens have moved as the frame before left it, so a jump goes to the frame before first (`calls`). `tools/ways` and `tools/twice` watch over that. Pages of others do things ours never do: the registry showed the last one at the first frame of every process.
- `frame()` in `prelude.js` does to the timeline what HyperFrames does. When it finds the film's timeline it goes a ten-thousandth of its length ahead and back (`bind`). GSAP is told before that that the screen has been drawn once, or it holds back the first values of a tween and the next one measures the old state. Every seek of HyperFrames ends with a second pass, a thousandth of a second back and forth. Ours leaves that out where no tween begins or ends near the moment (`quiet`), which is almost always.
- **What a frame does, and in which order**: the timelines, then anime.js, Lottie, frame sources and `hf-seek`, then which clips show, and only then the clock: timers that are due, then all that waits for a frame, GSAP's own clock among them (`beat`). That clock counts from the second frame on. What waits for a frame has two turns at 0 s and one at every later frame. A jump plays the frames between when something lives beside the timelines (`lives`), and else only lets the clock go on (`skip`). Functions in a timeline that start something outside of it are stops too (`stopsOf`). `sets-that-wait-for-the-clock`, `tweens-beside-the-timelines` and `tweens-that-functions-begin` hold this.
- **HyperFrames draws large blurs ahead.** Before a render, an empty element whose only filter is a `blur()` of 24 px or more, large enough and standing still, gets a small canvas with its picture (`staticBlurPrebake.ts` there, `bakes`, `bake` and `rebake` here). It looks a little different, and a canvas has a layer of its own, so what lies over it is rounded in another way. Only a render does it (`blurs-that-stand-still`).
- `gfx/look.blood` gives every frame a number for how it looks. Frames with equal numbers are drawn once, and `app/shelf.blood` keeps finished pieces of film under those numbers for the next render. The numbers are the same in every run, so nothing that goes into them may come from an address, a clock or the order of a hash.
- One process opens the page, goes to the first frame and splits into a copy for each core (`draw_pieces` in `app/draw.blood`, `kjs_split` in `js/jsc.c`). The copies share the memory it left, so a page is opened once. It stays at the first frame. When a copy is done and the others still have much to do, it splits off a new one, which may begin anywhere. A copy has none of the threads of the process it came from. So scripts run without helper threads, and the driver of WebGL gets `BM_GL_ALONE=1` (Mesa's `LP_NUM_THREADS=0` and no shader cache on disk), since a copy would wait forever for a thread it does not have. With a graphics card each copy starts the program again. With at most half as many processes as cores each one opens the page itself and draws with several threads.
- `app/rota.blood` shares out the frames through a table in shared memory. It has a word for every frame: who has it until when, or how long it took. Every piece has a copy at its first frame, as long as there are enough of them, because a piece is ready no sooner than its encoder and that begins with the first frame. More copies share the pieces evenly. Each goes on until it comes to a frame that somebody has, then jumps ahead to where it saves the most time, or ends. Whoever draws the first frame of a piece of 60 encodes that piece and gets the rest of its frames from the others as files.
- **One process per real core, from eight cores on** (`one_per_core` in `app/render.blood`). There the bandwidth of the memory is the limit, not arithmetic: on a Ryzen 9950X four renders side by side on four cores each take twice as long as one alone. The program holds itself to the first thread of each core with `taskset`. It reads the pairs from the files of the kernel, because `lscpu` can take 0.6 seconds. `-w` turns this off, and so do macOS, a machine without two threads per core and a share of cores set from outside. How many processors there are says `cores`. A container can see all of them and yet have only a share of their time. `nproc` does not know that share, so `cores` reads it from `cpu.max` of its group and of the groups around it.
- **Memory.** Scripts, video pictures and kept layers can make a copy grow from 0.4 to 2 GB, and nobody knows that before. `Vm.spare` asks the system, and the groups of processes this one is in, how much is left. As many copies begin as there are times 1200 MB, and more follow while there is room. A copy goes on only while there are 256 MB for each one before it. Then it ends what it began, leaves, and the first process begins a new one for the rest when there is memory again. With less than 128 MB for each it does not even end that: it gives its pieces back in the table (`Rota.give_back`) and leaves at once. A page of 100,000 circles grows by 2 GB in each copy, and without this it took 8.6 GB where 5 were free. Each copy that left early doubles what the next one is thought to need. The first copy never stops. `BM_LESS=<MB>` makes the program believe there is so much less, to try this. A film comes out with the same bytes either way.
- **Memory that is only set aside.** JavaScriptCore sets 5 GB aside in every process, for compiled code and the shapes of objects, and uses some MB of it. That costs nothing until a system counts it, as with `vm.overcommit_memory=2` (`/proc/meminfo` shows it as `Committed_AS` against `CommitLimit`). There `settings` in `js/jsc.c` asks for 512 MB. Never ask for less than 256 MB of code: below that the library keeps code in another way, and on arm64 that ends it. `Vm.spare` then looks at what may still be set aside, and `Vm.weight` says what a copy takes of it as soon as it begins: for a small page 0.9 GB on x86-64 and 2 GB on arm64, where the library wants one block of 1 GB for itself. When only one copy fits, the process that opened the page draws by itself. `ulimit -v` counts more, also what nobody may touch: 64 MB for every thread. So under it, few processes with many threads need more than many processes. The machines of GitHub are good for trying all this, since `sudo sysctl vm.overcommit_memory=2` works there.
- `check` and `snapshot` share their moments the same way (`app/crew.blood`). Each copy looks at some moments with the page's own script, and `join` in `check.js` puts the parts together as if one had seen them all. For that the program starts itself anew without threads first (`Vm.alone`).
- Timers run on the time of the film. A page may wait for one while a frame waits for the page, such as a simulation that takes a break with `setTimeout` after every few steps. So `present` rings those that are due (`timers-while-a-frame-waits`). HyperFrames gets there only when it jumps, and then it hangs until its limit.
- Two ideas brought nothing over 14 to 30 films: a copy that splits in the middle of its work, and decoders that start before their frame is due (a film with 82 videos took a third longer).
- `gfx/tile.blood` draws only the tiles of 128 x 64 pixels whose key changed. Such a tile starts from the first step that differs: the pixels below a thing that moves are put aside once and fetched for every further frame. So nothing that draws may depend on how wide the region is, or on which step it starts from.
- Filters are lazy: `gfx/loom.blood` works out only the rows and channels that the steps after them read, and `gfx/noise.blood` makes `feTurbulence` for one, two or four channels.
- Clips keep the pixel format of their file until they are drawn (`gfx/yuv.blood`), with the same rounding as ffmpeg.
- WebGL calls wait in a list (`gl/webgl.js`) and go to the driver when somebody looks: the canvas shows, or the page reads it. Pages draw every scene at every moment and once more for every tween that calls their `render`, so a clear takes back the draws before it that nobody read. A clear of the colors alone does that too, for draws that left the depth and the stencil alone (`webgl-clears`): one page drew its picture seven times a frame.
- An antialiased canvas has four samples per pixel, but `gl/gl.c` works with one until the first shape with an edge inside a pixel. `covers()` asks the page's own vertex shader where the corners of a draw lie. `tests/pages/webgl-pictures-and-shapes` goes through all the ways from one to the other. 

## WebGL

- HyperFrames draws WebGL without a graphics card: ANGLE on SwiftShader. `gl/driver` is the same code, and only that gives the same pictures. Shaders like `fract(sin(x) * 43758.5)` turn the last bit of a sum into another picture. 126 expressions (`sin`, `exp`, `pow`, divisions, sums inside functions) come out with Chrome's bits, and Mesa's driver reached 46 of them. Copying Chrome's arithmetic into the shaders was tried and given up: it turns `x / 3.` into `x * (1. / 3.)` and `a*b + a*c` into `a * (b + c)` before it compiles, and Mesa changes the order again.
- `gl/driver.py` builds it on Modal in four minutes and says what differs from Chrome's build. That of Windows (`gl/driver/windows`) comes from the same recipe through the workflow `driver`, which is started by hand and takes 45 minutes. The files come out the same to the last byte on every machine, so whoever builds it elsewhere can prove that nobody touched them: two machines of different owners have to agree. When HyperFrames moves to another Chrome, take the revision of ANGLE from the `DEPS` of that Chrome.
- `gl.c` asks for a hardened context, as Chrome's is: variables and textures nobody filled are zero, and an index past the end of an array is held back.
- **`gl.c` looks at every size, offset and count of a call before the driver does**, and answers with Chrome's codes: 501 for what is below zero or far too large, 502 for what does not fit, 505 for a part of a picture without width or height, 500 for names that WebGL does not know. It never relies on what `webgl.js` has checked. The letters of a line in `CALLS` say how many numbers it needs at least, and nothing is read past `given`. `webgl-calls-with-mistakes` holds 140 such calls. Ask Chrome with the arguments of `tools/ref.mjs`: with others it answers differently.
- `BM_GL_FROM=<folder>` takes the driver from elsewhere. `BM_GL_FROM=system` takes the one of the machine. Mesa's software driver is faster on heavy shaders, with other noise.

### On a graphics card

Only on Linux with x86-64, where Chrome's driver is. `render`, `check` and `snapshot` take a card by themselves, as HyperFrames does. `--no-browser-gpu` and `--docker` forbid it, `--browser-gpu` takes any card, `BM_GL_CARD=off|auto|on|soft` goes before all of them, and `soft` puts the software driver in the place of the card, for tests. `tools/pages` and everything else that is no film uses no card unless `BM_GL_CARD` says so.

- **One process holds the card** (`bloodmotion hold`, started by the first page). A driver takes 0.2 seconds to open and does not survive the split of a process. The drawing processes send it their lists of WebGL calls over a socket and get pixels through shared memory. It keeps what the first page sent and repeats that for each copy, up to 1 GB. Beyond that every process opens the page for itself.
- **Every shader is rewritten** on its way to the card by a Vulkan layer (`gl/exact`). `sin`, `exp`, `pow`, divisions, roots, `a * b + c` and the way of folding constants are those of SwiftShader, bit for bit, or noise like `fract(sin(x) * 43758.5)` turns into another picture. It uses SwiftShader's own copy of `spirv-opt`: a newer one joins `(a * 2.) * (b * 3.)`, and the last bit differs.
- **A card has to pass a trial** (`gl/trial.c`): 72 functions of 256 numbers each. One wrong bit and the processor draws. One card of every generation of NVIDIA since 2016 was tried, and all pass: GTX 1060, V100, RTX 2060 SUPER, RTX 3060, RTX 4070 Ti SUPER and RTX 5070 Ti, with drivers from 580 to 620. AMD and Intel were never tried. The last two of these drew the same pixels as each other on 54 pages at three moments, the GTX 1060 others on 6 of them. When SwiftShader changes, `out/bloodmotion hold -1` prints the new sums.
- When the card gives up, drawing processes end with 77 and `render` makes the film anew without it. Other commands start themselves again.
- A page hears the limits of the software driver, not those of the card: four samples, 8192 pixels, lines of one pixel. More would be used, and the picture would be another one.
- Copies of the page begin with 8 processes, because each repeats the page's calls one after the other. More follow while there is work.
- `BM_TIME=1` says how long the card took to open and to repeat, `BM_GL_SHADERS=<folder>` writes every shader before and after.

## WebGPU

Only on Linux with x86-64. `gl/webgpu.js` is `navigator.gpu` for a page. It writes the calls down as numbers, and `gl/gpu.c` says them to Dawn, the library that Chrome has for this. `gl/dawn.sh` builds it from Chrome's revision in two minutes.

- **It always runs in a process of its own** (`bloodmotion hold <wish> gpu`), with a card or without, in the way of WebGL on a card: lists over a socket, pixels through shared memory, a thread for every page.
- **Who gets it.** HyperFrames draws WebGPU on a card. Where it has none, a page with `data-requires-webgpu` on its root ends with an error, or SwiftShader draws it when `PRODUCER_ALLOW_SOFTWARE_WEBGPU=true` allows that, and every other page finds no adapter. Here SwiftShader draws the pages with that word without being asked, and the others find no adapter either.
- **Shaders go to the card as they are**, without `gl/exact`, because a card is what HyperFrames draws them on. 36 items of its catalog were looked at, at three moments each: all 108 pictures have the same bytes as HyperFrames' own on the same card (RTX 4070 Ti SUPER), and without a card the same bytes as its own on SwiftShader.
- On a card all pages share one device. SwiftShader works through the queue of a device in one row, so there every page has its own (`each` in `gpu.c`). One picture keeps all cores busy there, so at most 3 processes draw (`WITHOUT_CARD` in `app/crew.blood`).
- Answers are there at once, so promises are settled from the start. Mistakes reach error scopes and `uncapturederror` as in a browser (`webgpu-answers`). A call that breaks off because the page got it wrong is not sent.
- JavaScriptCore does not know how much memory lies behind a texture, and `weighs` tells it. Without that a page that makes new ones for every frame filled a card with 4.7 GB in 600 frames, now it is 1.2 GB.
- A page that keeps something from one frame to the next, such as the older pictures that three.js mixes in against flicker, comes out a little different when many processes jump into it: 49 to 51 dB in `frost-sequence-camera-orbit`. HyperFrames has the same with several workers. With `-w 1` the film is the one of a single worker: 50 of 50 frames had the same bytes as HyperFrames' on the same card.
- When the card gives up, the film is made anew without it. When SwiftShader does, there is nothing else to try.

## Clips and timelines

What the runtime of HyperFrames does before the first picture was measured in renders, not read from its preview. `boot`, `settleIn` and `__start` in `dom/prelude.js` follow it.

- Every `gsap.timeline()` of a page is a wrapper (`hf/queue.js`). Its tweens are made when something reads it, so a page that never reads its timeline sees other start values than one that does.
- Timelines in `window.__timelines` that no one put into the film's own are joined to it at the `data-start` of their composition. A page without a timeline for its root gets one. The film's timeline is made as long as `data-duration` with an empty tween, and what repeats or goes back keeps to its own length.
- A joined timeline is let go (`paused(false)`) **once**. Doing it again draws it at a time before its start and takes back what its first tween had set. A scene then shows wrong for its first frames, and only in a film: `inner-timeline-at-its-first-frame` watches over that.
- A render asks for the sound before the first picture (`sounds()`), and with a tweened volume that walks the whole film and back. So the first frame of a film is not a page that nothing has touched. `--played` does the same.
- A clip shows from its `data-start` for its `data-duration`. HyperFrames writes `visibility` on it, and only on elements that have a time of their own. The picture of a `<video>` shows for as long as the video itself runs, even in a scene that is over, unless something has `display: none` or the scene comes from another file.
- `Array.prototype.sort` in Chrome 158 asks its question in another order than JavaScriptCore. Pages that sort with a random answer see it, so `timSort` in `prelude.js` does what V8 does.

## The order in which boxes are drawn

`Painter.flow` in `dom/paint.blood` goes through a stacking context as a browser does: the backgrounds of all blocks, then floats, then lines, pictures and the items of flex boxes and grids, outlines last. A float and an item are drawn whole in their turn. So a block that is pulled up over a picture has its background under the picture and its text over it. `order-of-boxes-that-overlap` has thirty such cases.

What makes a box hold absolute and fixed ones, or stack by itself, was measured property by property (`what-a-box-holds`): in Chrome 158 `container-type` does neither, `contain: layout`, `contain: paint` and `content-visibility` do both, and every word of `will-change` has its own answer. Only the word `transform` also gives a layer of its own.

A block inside an inline box (`<a><div>`) stands between the lines and is as wide as the block around it. Its margins join with those outside when no line comes between (`Layout.cross` in `dom/lines.blood`).

A mask cuts two things one after the other: first what `backdrop-filter` drew of the ground, then the content. Each is multiplied by the mask and by the opacity (`veil_of` in `gfx/filter.blood`, `masks-over-what-lies-behind`). Before that both are cut to the whole pixels around the border box, unless the mask only names `<mask>` elements (`masks-on-plain-colors`).

## Lines on text

`Painter.deco` in `dom/paint.blood` follows `text_decoration_info.cc`, `text_decoration_offset.cc` and `inline_paint_context.cc` of Blink.

- **Who wears a line.** A `text-decoration` goes on to every box inside, also to blocks, flex and grid items, list items and cells. It stops at floats, placed boxes, inline blocks, readings of `<ruby>` and markers outside (`Layout.lined`, `lines-that-boxes-hand-on`). The outermost line is drawn first.
- **Which box measures it.** The underline hangs on the box that asks for it, at its true place between the pixels. For a line that comes from a block that is the block around the text line. An overline and a line through text start at the top of the text's own font, and only their thickness and the way down come from the other box (`Layout.gauge`, `lines-on-raised-and-smaller-text`, `lines-on-text-between-pixels`). Vertical text goes by its own font.
- **Waves** go on from one piece of text to the next, dots and dashes begin anew (`waves-and-dots-over-pieces`).
- **Where text stands.** The width of every piece is rounded up to 1/64 of a pixel (`lu_up`). The top of a text is rounded together with that of the line, or of the inline box around it when that is a piece of its own: when it draws something, takes room, or holds text that is raised or of another height (`Layout.stands`). A box that only fades or has a filter should be such a piece as well and is not: a page is not laid out anew for these, so a frame would depend on the way there.
- A link is only blue and underlined with an `href`.

## Pictures and what cuts them

An `<img>` draws only the part of its picture that lies in its content box, and nothing cuts it. So a soft side counts once (`ImagePainter::PaintIntoRect`). Round corners are a clip before that, and there a soft side counts twice. `overflow: visible` takes both away, the corners too. A canvas is drawn whole and cut to its box, and what lies behind an `<img>` is always cut to its border box (`BackgroundShouldAlwaysBeClipped`, `Bleed.Clip`). `pictures-cut-to-their-boxes` has all of them. A clip of the page is an `<img>` in this, since HyperFrames puts one in its place.

A `clip-path` that draws an upright box, with `polygon()` too, is a clip like that of `overflow` (`PathToRRect`) and joins with the one around it (`clip-paths-that-join`).

## Backgrounds between the pixels

Blink keeps two versions of every box, the one it laid out and the one it paints on whole pixels, and a background needs both (`ground` in `dom/ground.blood`, after `BackgroundImageGeometry`).

- A gradient is as large as the painted box, and `background-size` in percent goes by that one too. `background-position` in percent goes by the room in the box as it was laid out (`gradients-on-boxes-between-pixels`).
- The content box lies as far inside as its border and padding say, not as far as their whole pixels do. That goes for masks as well (`content-boxes-between-pixels`).
- One tile that covers the box is drawn as it is. Otherwise the gradient becomes a picture that repeats, with a pattern of its own. The last background counts as covered when its tile covers the painted box, if it is cut by nothing but the border box (`CanUseBottomLayerFastPath`). All others have to cover the box as it was laid out, so a box that is half a pixel wider than its paint has a tile that repeats and never shows it twice.
- **A picture that repeats goes through floats**, from its texels to the page, and is rounded once, to the nearest: Skia's pipeline has no 8 bit steps for repeats (`Rounding.Once`, `Tex.even`). That holds for tiles of gradients and of SVG files. Bitmaps that lie upright take Skia's older way in whole numbers. Grids and fields of dots on see-through ground were a level off all over before this (`see-through-patterns`).
- `background-clip: text` cuts to the painted box first and then begins a group, whose pattern starts at the first pixel of that cut (`first_pixel`, `gradient-letters-scaled-and-turned`).

## Margins that touch, and lines with nothing in them

All margins that touch count together: the largest positive one plus the most negative one (`Meet` in `dom/layout.blood`). A block without border, padding, height and lines, and without a formatting context of its own, lets them through and adds its own. A cleared block that had to go below a float ends that. `margins-through-hollow-blocks` has 35 cases.

Content that has nothing but empty inline boxes, blanks, floats and boxes out of the flow makes no line, also after a `<br>` (`next_across` in `dom/lines.blood`, `inline-boxes-with-nothing-in-them`). A space without width, such as that of `<wbr>`, counts as text.

## What a declaration says

- **Variables** are put in after the cascade, each at the element that sets it (`settle_names` in `dom/cascade.blood`). One that names itself, or a name that nobody set and that has no fallback, has no value, and a declaration that uses it counts as `unset`: the one before it does not come back (`variables-inside-variables`).
- **A value that makes no sense** leaves the declaration before it in place. `dom/refused.blood` knows such values (`values-that-count-for-nothing`).
- `getComputedStyle` lists every property that Chrome lists, and says what it starts with where no style names it. `dom/said.blood` finds the words Chrome uses.

## Rows and columns as wide as what they hold

`Layout.along` in `dom/layout.blood` measures a flex row by its content the way Chrome 158 does (`rows-as-wide-as-what-they-hold`, `columns-as-tall-as-what-they-hold`): an item asks for the larger of its content and its `width`, but leaves the size of its `flex-basis` only as far as it may grow or shrink. A percent basis counts as content there. So does one in a column whose height comes from nothing but `min-height`, also the `0%` that `flex: 1` stands for. `basis_share` in the style tells that `0%` from a plain `0`.

## Canvases without see-through

`getContext('2d', {alpha: false})` starts black, `clearRect` makes it black again, and no blend leaves it see-through. As a source for `drawImage` it is empty until something was drawn on it. WebGL with `alpha: false` shows black before the first drawing, and Chrome keeps only 16 WebGL contexts at a time. The edges of `clearRect` are never soft (`canvases-before-the-first-drawing`).

## Pictures and faint colors on canvases

- A picture that stands upright on a 2D canvas and is at least one pixel wide and tall has hard edges, wherever it lies: each pixel is in or out. A turned or thinner one has soft edges. Sines below 2^-16 count as zero, so a quarter turn by `rotate()` is upright. An SVG file cuts itself on the whole pixels around it.
- At the edge of a part of a picture, colors blend with the pixels next to that part.
- Skia rounds products of two bytes to the nearest in `screen`, `destination-in`, `destination-out`, `source-in` and `source-out`, and roughly, `(v + 255) >> 8`, in all other modes. A plain color is multiplied by its alpha and rounded once, except in `source-over` (`gfx/pixel.blood`, `gfx/blend.blood`). `getImageData` divides in floats and goes to the nearest.

## Canvases that draw elements

HyperFrames starts its Chrome with `CanvasDrawElement`. Chrome 158 knows only the newer form of it: `<canvas content="drawable">`, and the attribute `drawable` on every element that may be drawn. The older `layoutsubtree` does nothing there and `drawElementImage` throws, so a page of the registry that still uses it draws nothing in HyperFrames. Ours answers the same, with the same words.

- **Layout.** What stands right in such a canvas is a block in the corner of its border box, as wide as what it holds, whatever `position`, `float` and the insets say (`Cascade.stage`, `what-elements-on-canvases-hold`). A `drawable` one deeper inside lies where the flow puts it and is left out of the picture of the one around it. What stands in any other canvas has no boxes.
- **Pictures.** A paint takes a picture of every drawable element (`Page.take_prints` in `dom/prints.blood`). It is the list of its drawing steps, with its own transform, opacity, filter, clip and mask and without those of its parents. `drawElementImage` puts these steps into the canvas, so letters stay sharp at any size. Textures of WebGL and WebGPU get theirs through a canvas that nobody sees (`onStage`). The rectangle it is drawn into cuts without soft edges, on the pixels that Skia takes (`scan_crisp` in `gfx/cover.blood`, `the-edge-of-elements-on-canvases`).
- **Size.** An element is as large on the canvas as on the page, times the pixels of the canvas for each pixel it shows. How large it shows is that of the last paint, how many pixels it has is that of the moment.
- **Time.** A film has one paint per frame, after the seek. What a page draws in `onUpdate` shows the element as the frame before left it, and what it draws in the `paint` event shows the frame itself (`drawn-elements-in-time`). So a jump goes to the frame before first (`before` in the prelude). `present` paints.
- **HyperFrames uses it too.** With `data-motion-blur-tier="capture"` its motion blur takes a picture of each moving part and adds up many of them on a canvas (`motion-blur-by-capture`). For that it paints several times in a frame, until `__blur.busy()` says no. The canvas has 16 bits a channel (`colorType: 'float16'`). Pictures that are added up on such a canvas one after the other share a sum (`Layer.sum` in `gfx/scene.blood`) and are rounded once: rounded one by one, thirty faint ones were up to 17 levels off.
- A page can also put its picture together by itself when all has been painted (`pictures-that-a-page-puts-together`). It puts its own function around `__hf.seek`, and all that moves runs inside of it (`turns`). There it sets `__hf_page_composite_pending`, and then it is called at `__hf_page_composite_prepare` before the paint and at `__hf_page_composite_resolve` after it. HyperFrames gives pages `__hf` from the start, and the functions in it and in `__player` when their scripts are done.

## SVG files as pictures

An SVG file in `<img>`, a background, a mask or `drawImage` is a document of its own (`Vector` in `dom/images.blood`), with its own layout and fonts. Nothing outside the file is loaded.

- It is read as strict XML (`dom/xml.blood`). One mistake and there is no picture, as in Chrome. `drawing-files-are-strict` holds 43 kinds.
- A file may give both lengths, one, or none. As an `<img>` with nothing but a `viewBox` it is as wide as the room it gets. As a background it fits like `contain`. With `preserveAspectRatio="none"` it has no size and no ratio at all, even when it gives one length. `Images.natural` and `Images.sized` say it for both.
- `:root` is the `<svg>`. Letters in it are hinted, see the known gaps.
- The picture ends at the whole pixels of the device. An `<img>` that an overflow clip cuts shows only what lies in the whole units around that clip: Blink takes it for a sheet of sprites (`Painter.in_sight`, `drawings-cut-at-whole-pixels`).
- A canvas is the measure for a file without lengths that is drawn on it (`sizeOf` in `prelude.js`, `drawings-on-canvases`).

## Fonts by name

HyperFrames sets `text-rendering: geometricPrecision` on every element of a page. That turns hinting off and changes where the baseline is rounded. It does not reach SVG files, frames and canvases (`Inh.rough`). Such letters look different there: `dom/fits.blood` hints them with `font/hint*.blood`, but only those of installed fonts that the page names, not web fonts, not fonts found for a missing character, and not turned or fake italic ones. They get their edges and tones from `Raster.add_letter`, and so do their strokes. Chrome 158 reads fonts with Fontations (`skrifa`), not FreeType: where the two differ, follow `skrifa`.

`skrifa` works in whole numbers. A size is cut to 1/64 px and every point of a letter lands on 1/64 px. Points that a font leaves out lie in the middle of two of these, cut again, and the parts of a composed letter move by an offset that was cut for itself (`Cut` in `geom/letter.blood`, `letters-as-the-font-scaler-cuts-them`). Such a step can move a slanted edge by a quarter of a row. Above 256 px a letter is a shape, made from its outline at 64 px (`huge-letters-made-small`).

SVG text is set as one line first and then cut into runs that move. The head of `dom/letters.blood` says how.

`dressFonts` finds the families a page asks for in the way HyperFrames does: in `font-family`, in the `font` shorthand over any number of lines, and in variables, also where a variable names only a kind of font such as `system-ui`.

## How Chrome rounds its layers

`dom/layers.blood` and `gfx/plan.blood` follow these. Each was found with a page of its own and stands in `tests/pages`.

- A box keeps its fraction of a pixel only while its transform, and every keyframe of a running transform animation, is a plain move. `scale(1)` and `rotate(0)` count as that. `will-change: transform` always drops it. `will-change: translate`, opacity, filter and `backface-visibility` keep it.
- 3D functions that only move in 2D make a layer when the layer is opaque all over. With a scale, a turn, an effect or real depth they always do. `rotateZ()` alone, or `perspective()` with nothing but 2D functions, make none.
- Letters on a layer of their own are drawn on whole pixels but cut at the edge of the layer, with its coverage taken twice.
- Planes of a 3D scene that has a child with `mix-blend-mode` lie flat on one surface: they keep their order in depth, but the perspective inside is gone, and the blend mixes only what is on that surface.
- The size of a layer counts each box with its rect before rounding, except where the only thing a box paints is one color. A shadow counts with `ceil(1.5 * blur) + spread` around that rect (`ShadowData::RectOutsets`, `layers-with-shadows-between-pixels`).
- **How large a layer is filled.** What stands under `will-change: transform`, `scale`, `rotate`, `translate` or `perspective` is filled as large as it shows at first, at least at its own size, and keeps that until it goes away or its size in whole pixels changes (`Painter.hold`, `layers-that-keep-their-scale`). Shown larger it is blurred, in HyperFrames too. Its letters keep the fraction of a pixel of that first moment and move smoothly from then on. Without the hint letters fall on the pixels of every frame (`letters-in-layers-on-the-move`). On a surface whose pixels are none of the screen, as on every turned one, letters have nothing to fall on, and the layer is filled from its corner (`PixelAlignmentOffset` in cc, `aligned`, `letters-on-turned-surfaces`). So a process that jumps looks at every frame since the clip around such an element began (`looksFrom`).
- **Where the pattern of a gradient begins.** Its steps of 8 x 8 pixels count from the corner of the layer, anew in each tile of 254 pixels, and hard stops are worked out from there as well (`Tiles` in `gfx/grade.blood`, `gradients-in-layers-of-their-own`, `hard-stops-on-half-pixels`). What is painted as a group begins its own pattern at its corner: opacity, a blend, a mask, a filter, and a transform that is nothing but a scale. Moves and turns make no such group, nor does a scale with a `backdrop-filter` inside. In a tile where the group is a single shape the opacity goes into the paint of that shape, which is dithered after it has faded (`Planner.unfold`, `patterns-in-painted-groups`, `groups-that-fade-by-tiles`). Letters never take it, as they may lie over each other (`SupportsFoldingAlpha`), and letters without a color count as a shape like any other (`letters-fade-together`).
- Blends with a single product (`source-in`, `destination-in` and so on, masks too) and `screen` round to the nearest, those with a sum of products cut (`mode16` in `gfx/blend.blood`).
- **A painted group** (`opacity`, a blend) is laid over the page by Skia. It fades and lands in one rounding when it lies inside its clip or the clip is hard. When a soft clip cuts it, it fades first (`Planner.pop`, `groups-that-fade-in-round-clips`).

## How Chrome lays its layers down

The judge has no graphics card, so its compositor is `SoftwareRenderer` (`components/viz/service/display/software_renderer.cc`), which draws every layer with Skia, one after the other. What it is given comes from `cc/` and from `compositing/` in Blink. `Painter.lay_all` in `dom/layers.blood` follows these files, and their names stand there next to the rules.

- **Who has a layer.** Canvases and glass always, and so has all that lies over them (`Painter.layers`). A canvas with no ground, border or shadow paints nothing besides itself, not even a place to click (`turned-boxes-between-canvases`). Clips have none: HyperFrames puts an `<img>` in the place of a `<video>` (`titles-over-clips`). For a layer the opacity is cut to a byte, where it is painted it is rounded to one (`Layer.fade`, `opacity-in-steps-of-a-byte`, `canvases-that-fade`).
- **Who has a surface**, a picture that several layers are drawn on before it is laid down: what has a filter, glass, a blend or `will-change: filter`, and a card that lies flat in a 3D scene. A filter that does nothing counts too, such as the `blur(0)` that most tweens of a blur end with, and one that an animation still moves (`Mark.Idle`, `filters-that-do-nothing`). A single layer on such a surface is mixed twice when it is turned. What only fades, or has a running animation of its opacity, has a surface when it holds two layers or more, and `will-change: opacity` alone has none. A group with a blend or glass inside keeps its own (`Sorter.scopes`). A clip has one when it stands askew to what is around it.
- **Fading once or twice.** A single layer on whole pixels fades and lands in one rounding, and a layer of one color takes the opacity into that color. A surface, a layer between the pixels (also one whose letters were moved onto them), and a WebGL canvas, which is turned over on the way, fade first and land after that (`layers-that-fade-alone-or-together`, `webgl-canvases-that-fade`).
- **Page sizes with a hair.** Where `2 / n` times `n / 2` is not 1 in 32 bits, nothing lies on whole pixels for Chrome, and everything fades twice (`leaves_hair`). That holds for 440, 460, 880, 920 and 940, but for none of the usual sizes of a film. A test page should have another size, unless it is about this.
- **Opaque layers are copied**, soft edges and all, while others are mixed with the ground. They start out in their color, which shows where their last pixels are only partly covered. A layer is opaque when its opaque part covers all of it and one plain color covers half of it. Gradients and pictures alone never count, whatever they hold (`Lay.hides`, `Sorter.tint`, `which-layers-are-opaque`).
- **Sides.** Nothing smooths the sides of a layer or a surface whose map only changes the size and moves by whole pixels (`IsScaleAndIntegerTranslate` in `DoDrawQuad`, `surfaces-of-scaled-groups`). Every card of a `preserve-3d` scene has a surface of its own, and a group that is only scaled has one from two layers on, filled at the next whole scale. What is only moved and sized ends on whole pixels, the nearest ones, though what is in it is mixed (`crisp_sides`, `layers-that-are-only-scaled`, `layers-a-hair-off-the-pixels`). What is turned, skewed, or nearer or further in perspective has soft sides, and those are soft once (`sides-of-turned-layers`, `cards-over-a-layer`).
- **Surfaces** begin on whole pixels, unless something turns them or depth makes them larger or smaller (`Sorter.nearer`). Their bitmaps are whole multiples of 64 pixels wide and high. What is left over is empty, and mixes into the last pixels on the right and below when the surface is laid down askew. One with a filter has a picture of just its size, but one with only the place for it (`will-change: filter`) has not (`spare`, `groups-of-many-sizes-turned`). A canvas has a clip of its own, so it does the same.
- **Layers on a surface** lie there in the numbers of its own room (`Sorter.stand`, `settled`). The way over the screen and back left 1.1999989 of a scale of 1.2, and then every pixel took a little of its neighbour, up to 21 levels at letters. The fine pattern of a gradient starts at the corner of its layer in the picture of a filter too (`Lens.grid`, `scaled-layers-in-filters`).
- **A blur of nothing** changes nothing on what is upright. But Skia blurs on an upright surface and lays that down turned, so what is turned and painted gets softer edges from `blur(0)` (`Painter.effects`). `brightness()` and its kind do not do that.
- **Digits.** Maps that only move and size are counted in 32 bits, step by step, and in 64 as soon as something turns (`lin_inside`, `own_corner`). Sizes are rounded up without mercy: 100 pixels at 1.2 are 120.0000076 and make 121, but 60 make 72 (`Room.spans`, `Sorter.cast`, `glass-that-is-scaled`).
- **Pictures and layers between the pixels** are mixed with weights of 16 bits, as Skia's `bilerp_clamp_8888` does (`Walk.Keen` in `gfx/picture.blood`). Pictures that repeat, or that end in nothing, go through floats (`Tex.even`).
- **Glass** (`backdrop-filter`) covers whole pixels, wherever its box lies, and its round corners are cut in a picture that begins at such a pixel (`glass-between-pixels`). It takes the ground as far as the box and the surface reach, whatever clips lie around it, and mirrors it only there. It fades in floats and lands as `glass_row` says: `what-shows-through-glass` has all 256 grays. The `filter` of the element goes over the ground too. Turned glass takes the ground of the upright box around it, with empty pixels on the right and below before the ground is mirrored, and is laid down like any surface (`glass-that-is-turned`). Scaled, its box is counted in 32 bits and rounded out, and what a blur sees is cut to that box once more in the space of the filter (`glass_plate` in `gfx/filter.blood`, `glass-that-is-scaled`).

## How Skia cuts the edges of boxes, circles and clips

The same upright box gets other soft edges, depending on where it comes from (`Edging` in `gfx/box.blood`). `round-clips-at-fractions`, `boxes-at-fractions`, `sides-of-boxes-between-pixels` and `clips-between-pixels` hold these rules. The numbers in the unit tests of `gfx/box.blood` and `gfx/walk.blood` are Chrome's own.

- **A box drawn as a box** (`Drawn`: a CSS box, a picture, `<rect>`, `fillRect`): its sides go to the nearest 256th of a pixel. A corner gets the product of its two shares, cut down. A box that stays within one row or column loses one part.
- **The stroke of a box** with sharp corners (a CSS border of one width, `<rect stroke>`, `strokeRect`) is a box with a hole. Its sides are cut down to 256ths. Where both edges of a line thinner than a pixel fall into one pixel, the line moves to the outer side of that pixel (`framed`, `scan_frame`). Four borders alike are one stroke, fewer see-through ones of one color one path, and opaque ones boxes side by side (`Painter.borders`).
- **A path** goes by quarters of a row and 256ths of a column (`Walked`). But an upright box, also the outline of a short straight line or a letter that is a single bar, gives each pixel its exact share when it fits into a mask (at most 32 pixels wide and 1024 in all) and three columns or more of it show (`Small`).
- **A clip** goes by quarters of a row, whatever its shape. An upright box cuts hard on whole pixels when all of its sides lie within an eighth of one and no clip around it is soft (`clip_box`). Clips that follow each other in one transform, with nothing drawn between them, are one clip and not two (`Planner.joined`). One that is not convex adds up its whole rows as well (`forceRLE`), where a filled shape draws them at once (`round-clips-that-are-turned`).
- **A round border** of one width is a line along its middle when its corners allow that, else the space between two shapes (`stroked_ring`, `round-borders-of-all-widths`). How wide a line under one pixel counts comes from a quick length, the longer part and half of the shorter one (`quick_length` in `gfx/hair.blood`). The sides of a round border in two tones are whole bars that are cut to the ring, and their tones are cut to bytes (`Painter.round_fill`, `whole_level`, `round-borders-in-two-tones`).
- **A round box with a ground and a border one can see through** is painted on a layer that is cut to its outer edge, so its corners are weighed twice (`cards-with-see-through-borders`).
- Next to nothing (less than 8 of 255) counts as nothing, and nearly all (more than 247) as all: in the small boxes above, and wherever a clip or a path too large for a mask adds up a row. A small path that adds up in a mask keeps such values.
- **Convex shapes** are walked another way than others. Skia asks the points of the shape on the screen, and once more those that lie in the tile (`Planner.bulges`). An upright scale keeps the answer of the page only for shapes with upright sides.
- **Arcs** of SVG paths are conics of a third of a turn at most, reckoned in 32 bits (`arc_to` in `dom/path.blood`). Their last bit decides where a side turns, so `geom/libm.blood` has the sines, tangents and angles of the C library that Chrome calls (`arcs-of-paths`). `getTotalLength` and `getPointAtLength` go by cubics, `pathLength` by the length of what is drawn.
- **Dashes** are measured at the size of the page and laid at the size of the screen. So a line that waits out of sight shows a dot at its end when it is shown larger (`lines-that-wait-to-be-drawn`). A straight upright line whose marks and gaps are equally long and whole is a row of boxes (`marks_of`), everything else is one path.
- **Curves.** Where a side turns in the middle of a row, its edge runs on to the end of that row, up to an eighth of a pixel out of the shape's box. Clips and small shapes are held inside the box, large ones are not (`held` in `gfx/walk.blood`). The box is that of the path's own points. The parts an arc is cut into can end a hair outside.
- **Shadows** are made for a small box and stretched (`gfx/shade.blood`). That of a round box stands on whole pixels and covers every pixel the box touches, when there is a straight part between its soft corners. Small boxes, circles, pills, turned and inset ones keep their fraction of a pixel (`filterRRectToNine`, `round-shadows-between-pixels`). That of a plain box is worked out for the smallest box with the same edges, which can be smaller than the blur is wide (`filterRectsToNine`).
- **Clips that only this engine makes** are no clips to Skia: the edge of a composited layer. They have the edges of a box that is drawn (`edge` of a `ClipBox`). The same goes for a side of a border without a slant, which Blink draws as a box (`box` of a `Fill`).

What is left comes from Chrome's tiles. It reckons in the coordinates of the tile, which begins at a multiple of 254 pixels, so the last bit of a side or a curve can be another one there. Of a circle two pixels can be 8 levels apart, which was so for 3 of 44.

A side of a `border-image` that repeats is no row of pictures in Blink. It draws one piece with its gap into a tile of whole pixels, cuts that hard, and repeats the tile with smooth sampling (`dom/nine.blood`).

## Where the picture of a filter ends

What goes into a filter is a picture with an end, and a filter that moves it by parts of a pixel shows where that is. `shifts-in-filters` holds these rules. They were read in Skia (`SkImageFilterTypes.cpp`) and Blink (`paint_chunks_to_cc_layer.cc`) and then tried in Chrome.

- The picture has room for whole units around each shape, counted in the space of the shape, and for whole pixels around those. A stroke gets room for the longest miter it could have. Where the result of a `url()` filter goes on, so does the picture (`gfx/size.blood`).
- `feOffset` moves by the nearest whole pixels. The part of a pixel that is left fades the first row or column, but only on a side where the picture ends with its shapes.
- A step that looks at single pixels never sees that fading: `feBlend`, `feComposite`, `feGaussianBlur`, `feMorphology`, `feConvolveMatrix`, the lights, and the map of `feDisplacementMap`. `feMerge`, `feTile`, the source of `feDisplacementMap` and the end of the filter draw their input, and that shows it (`take` and `take_drawn` in `gfx/loom.blood`).
- A step that cuts the moved picture has it drawn first, so there it shows as well: the lower picture of `out`, the upper one of `atop` (`Loom.pair`). The tiles of Chrome cut too, which is not copied.
- A turned or slanted filter has an empty row all around its source. Without that its edge would be soft twice.

## How Chrome times animations

`animate` in `dom/style.blood` does this for stylesheets, `_at` in `prelude.js` for `element.animate`. Measured with pages in the browser itself, and with whole films of HyperFrames.

- Times are 64 bit numbers. With 32 bits a step came one frame late.
- A moment up to a millionth of a second beside the start or the end counts as that boundary. The boundaries between two turns are exact.
- `steps()` adds the jump at the start before it rounds down. Just at a step the new value shows. The old one shows before an animation begins (with `backwards`) and, when it runs in reverse, after it has ended. An `element.animate` with a delay also shows it at the very start, because Chrome does not look again while the progress stays 0.
- A property that the first key does not name goes by the easing of the animation there, not by that key's own. Chrome 153 still took that of the key.

## Colors

`dom/dye.blood` keeps the space a color is written in (`Dye`). `read_dye`, `read_color`, `read_ink` and `halfway` do what Chrome 158 has in `css_color_function_parser.cc`, `css_parser_fast_paths.cc` and `interpolable_color.cc` (`colors-as-written`, `colors-between-keys`).

- A stylesheet keeps the numbers of a color as they are written. Only `rgb()` with commas makes one byte of its alpha: `.5` is 128 of 255. Hex colors are bytes anyway.
- A color that a script gives to a canvas or to the style of an element goes a quicker way (`FastParseColorInternal`), if it is `rgb()` or `hsl()` with plain numbers. There the alpha of both and the channels of `rgb()` become bytes, but not when the alpha stands in percent. Ours does so for canvases only. In a style it makes half a level at most, and only for `rgb(1 2 3 / .4)` and `hsl()`: GSAP writes commas.
- `getComputedStyle` and `fillStyle` tell colors of the old kinds by the byte: two digits of alpha, or three where two would name another byte. All others are told in their own space.
- Two colors of the old kinds (names, hex, `rgb()`, `hsl()`, `hwb()`) mix in sRGB, all others in Oklab, between keys and in gradients that name no space. `none` and `rgb(from ...)` make a color a new one. Colors beyond sRGB are mixed as they are and cut at the end.
- `currentcolor` in a key is the color of the element itself, and in the property `color` that of the element above. Where an animation moves `color`, all that is mixed from `currentcolor` on that element moves with it (`Cascade.set_again`).
- A shadow whose color is made from `currentcolor`, as in `color-mix(in srgb, currentcolor 60%, transparent)`, is not mixed between two keys. It changes halfway, also in `drop-shadow()`. The word alone is mixed (`interpolable_shadow.cc`).

## What the judge says and what it cannot say

The browser of the judge is the one HyperFrames picks for itself: Chrome 158.0.8127.107 for HyperFrames 0.10.69. Until 2026-12-26 it was 153. Ten of 257 test pages look different between the two, and none of the 280 pictures of productions that are the same way to a moment. When HyperFrames moves on, take the pictures of `tests/pages` again and look at what changed.

A picture of a page that jumped to its moment is not a frame of its film when something says `will-change`: Chrome fills such layers when they first show. On `focus-rack` of the catalog the two differ in 270,000 pixels. Judge such a page by a render (`tools/truth`), and put `played` into its comment.

HyperFrames with several workers deals out the frames in turns, so each of them jumps over the frames of the others. A page whose GSAP pivots are measured when a tween begins then has another pivot in every worker, and its film shakes. The film of one worker is the right one, and ours is like that with any number of processes.


Two things that the judge does and a render does not: its preview gives a mounted composition no size from `data-width` and `data-height`, and it fills the layers of `will-change: transform` at second 0 before it jumps, so a still can differ from the frame of a film. Ours goes by the render.

`tools/score` compares single pictures by SSIM. Our bar is 0.99 for every picture, and 0.9994 is the mean now. SSIM hides small shifts of color and thin lines, so also look at the difference picture. Films with `<video>` are judged against frames from the HyperFrames renderer itself, not from Chrome's own video element.

Not copied on purpose: Chrome draws in tiles of 256 px, and pixels on the seams of turned layers, slanted edges and round corners differ by a step or two. Where a clip or a tile cuts a slanted edge, Skia puts the new corner on a quarter of a pixel, and all of the edge in that tile lies up to 1/8 of a pixel elsewhere, which can make 41 levels. So keep what is slanted on a test page away from 256, 512 and 768. And between two keys with `drop-shadow()`, one with a color of the old kinds and one of the new, Chrome 158 mixes the bare numbers of two spaces: a pink in Oklab on its way to yellow is pure red.

## Styles that are copies

The layout gives some boxes a style of its own: vertical text, tables with a caption, missing pictures, markers, first letters. `Cascade.own` makes one that only takes its colors from the element, `Cascade.own_whole` one for a box that is the element itself. `lend_sight` brings both up to date before each picture. A new kind of box that uses neither stands still while the page moves.

`getComputedStyle` decides where a GSAP tween starts. A property that `dom/computed.blood` answers with nothing, or with the text of the rule, starts the tween at 0. Print the values of both sides when an animation is right at its end and wrong on the way.

## Files from the web

Any address that begins with `http:`, `https:` or `//` goes through `Files.fetched` in `dom/web.blood`: pictures, clips, sounds, scripts, stylesheets, fonts, `fetch()`. `dom/web.sh` runs curl and keeps the file in `~/.cache/bloodmotion/web`. The scripts of a page wait for it, as in a browser. What the text of a page names in plain sight is fetched ahead, all at once.

- A file stays valid as long as its server promises, when that is 30 days or more, and Google's font sheets for a day. Everything else is asked for once in each run (`If-None-Match`). A run is known by the moment it began, which a render tells its drawing processes (`--since`): a mark on disk that is newer than that needs no question.
- The cache holds a gigabyte at most, and no more than a fifth of what the disk has left (`trim_shelf` in `app/shelf.blood`). Files of the web leave it by the date of their mark, not by their own date, which comes from the server and is often years old. A mark can outlive its file, so ask `Files.holds` and never the mark alone.
- `BM_INSIDE=<folder>` (`Files.inside` for a program that opens pages itself) is for films that somebody else made. Their pages read that folder, the font pack and the web, and write in the fonts of this computer, and nothing else: no other file of the user, also not through a link in the folder, and no server on this computer or in the network around it. A name or a redirect on the web can still lead to such a server: it is asked then, and the page does not get the answer. What these pages fetch lies apart from the rest, in `web-inside`.
- One process asks for a file, and others that want it wait. `<file>.who` names the one who asks. When that process is gone, the next one takes over.
- A server that does not answer is left alone for five minutes. Files that were fetched before are used then.
- `dressFonts` in `dom/prelude.js` asks Google for families that are neither in the font pack nor brought by the page, with the same words as HyperFrames: all letters of the page in both cases (`text=`), eleven weights. A `<link>` of the page to that family is asked instead. `tools/symbols.py` puts the arrows and signs of the pack's families into the pack, so a page with these does not need the web.
- HyperFrames takes `@import url(https://…)` out of a `<style>` and links the sheet at the end of `<head>`, so it wins over the rules around it. `liftImports` does the same.
- Google's Noto Color Emoji are drawings in layers (COLRv1), which this engine cannot read. `dressFonts` leaves that family out, and the installed emoji are drawn.
- The pictures of `files-from-the-web`, `fonts-from-google`, `sheets-in-folders`, `names-twice-in-clips`, `written-handlers`, `text-by-gsap`, `emoji-lines`, `entities`, `font-fallback`, `font-families`, `fonts-of-the-user`, `text-emphasis` and `text-lines` come from a render of HyperFrames (`tools/truth`), because only a render asks Google for fonts and keeps scripts back. `tools/far-sweep page` goes through its preview, which bundles the page and is not always the same: there every clip gets names of its own for its drawings, in a render only pages with mounted compositions do.

## When scripts run

HyperFrames keeps the scripts of `<body>` back until the page and its fonts are there (`text/hf-after-fonts` in its compiled pages). `boot` in `dom/prelude.js` runs everything in the order that was measured in a render:

1. the scripts of `<head>`, then its modules and deferred files, then `DOMContentLoaded`
2. the load events of pictures, sheets and sounds, for whoever listens by then, and `load` of the window
3. the scripts of `<body>` in their order, those of mounted compositions, then modules and deferred files. `document.readyState` is `complete` for all of them. Plain scripts that follow each other become one script, so a function of the second can be called in the first, and `document.currentScript` is the joined element. If the joined text cannot be read, they stay apart
4. what these scripts asked to do at `DOMContentLoaded` or `load`, in the order they asked

So a picture that stands in the page has been loaded before a script of `<body>` can listen for it, and `onload="…"` in the page cannot call a function that such a script defines. Clips are hidden until the first pass over the film, so `innerText` and `getComputedStyle` tell scripts so while the page opens (`veil`, `what-scripts-see-at-first`). Two things are kinder here than in HyperFrames: `window.onload` set by a script of `<body>` still runs, and a `<video>` of the page knows its length and size, while HyperFrames never loads it (`readyState` 0, `duration` NaN).

`in` on a style object, `CSS.supports` and the report of `check` know Chrome's own list of properties (`dom/chrome.json`). GSAP decides with it whether a name like `textContent` is a style or a field of the element. What Chrome does not know is not read either, such as `-webkit-backdrop-filter` or `line-clamp` without its prefix.

## Known gaps

HTML and CSS
- tables: `<col>` and `<colgroup>` give no width, no ground and no border, and `empty-cells: hide` shows the empty cells
- `feConvolveMatrix`: the pattern under it is off by a phase. `<ruby>`: readings wider than their base, `ruby-align: space-around`, the room under the line before
- `all: initial` on an inline element sets its line one pixel too high, and `all: revert` also drops the browser's own rules
- backdrop blur in perspective: its size and its cut edge (0.9915 on a test scene). Blended layers under an overlay of noise come out about one level too dark (0.993)
- a `from()` on `letter-spacing: .2em` differs when a page jumps straight to a moment, because Chrome's player has run every tween once before
- letters that trade places in Indic scripts other than Devanagari, and Devanagari where a vowel sign I follows a halant that the font leaves standing (`indic`)
- `anchor()` in a margin, `position-try-order`
- a margin at the top of a column, which Chrome drops. `view-transition-name` does not make a box stack by itself here
- `text-wrap: pretty` was measured, not read: 5 of 508 paragraphs break elsewhere (`wrap-pretty`)
- 3D matrix interpolation in `@keyframes`
- numbers that end a hair before or behind a whole pixel, or right between two, in the 32 bits of Chrome (`scale(1.1)`, `scale(1.2)` about the middle of a box): only glass follows that (`to_the_digit`). A line of letters can lie a pixel higher there, and the pattern of a gradient start a pixel sooner
- a gradient under `blur(0)` on what is upright and painted: its pattern starts a pixel sooner in Chrome, which is one level
- layers that keep their scale: an element that says `will-change: scale`, `translate` or `rotate` and has a `transform` as well, a child with `scale() translateZ(0)` in such a parent, one that a script takes out and puts back, and lengths over 4000 px
- groups painted for opacity in a mode that works in floats (`hue`, `soft-light` and so on) are one level off where the opacity is no whole byte. Glass that fades and has a shadow of its own is one level off as well
- glass that blurs on a page with a hair (940 or 460, not 1920 or 1080): Chrome's takes in one pixel from outside at one end and leaves one clear at the other
- layers and clips that are turned: the right side of turned glass with a mask is softer in Chrome, and the slanted sides of a skewed layer of one color with something on it are harder
- slanted sides and curves that reach out of the clip around them, or out of a tile of Chrome. Skia cuts them there before it moves their ends to quarters of a row (`SkEdgeClipper`), so what is left has other soft edges: up to 25 levels on a side that is almost level, 14 on the bends of a wavy underline
- the color of a soft edge: Skia mixes it in several ways, depending on how it draws the row (`blitV`, `blitAntiH`, `blitAntiH2`, masks of small shapes), and each rounds its own way. Two pixels at the end of a row of an opaque shape weigh `w + (w >> 7)` of 256 there, for example. Here every pixel weighs `w + 1`, so it can be one level off
- what is only scaled and holds two shapes or more is painted on a picture of its own in Chrome and laid down after that. Ours paints it straight onto the ground (`thin` in `gfx/scene.blood`), so see-through parts of it can be a level off
- a round border thinner than a pixel in a group that is only scaled reaches a faint column out of its box, up to 18 levels. Chrome cuts it at the bounds of the group
- the corner of a card that falls on exactly half a pixel of its surface can go the other way, since Chrome has a hair there from 32 bits
- `backface-visibility: hidden` with `opacity: 0` still has a layer in Chrome, so the pattern of what is painted after it begins elsewhere, one level
- thick dashes under a scale: a gap can lie a pixel further left in Chrome. `overflow-clip-margin` is not read
- a list item with nothing but its marker and empty blocks has no height
- Chrome 158: the soft edge of a clip to the content box inside round corners is a little smaller than ours, and dashed or double borders with a `corner-shape` are cut elsewhere (`corner-shapes`)
- `margin-trim` and `text-decoration-inset`, which are new in Chrome 158
- a padding in percent on a box as wide as what it holds counts for nothing in that width. `getComputedStyle` calls the `display` of a flex item `inline` when it was that before
- a font sheet on the web that names its files by relative addresses works here as in a browser. HyperFrames looks for the files in the folder of the page, does not find them, and shows the next font. And of a linked sheet with any `@font-face` it keeps only those rules, while ours keeps all of them
- controls: the parts a page can dress (`::-webkit-slider-thumb`, `::-webkit-progress-value` and the like). A slider with `appearance: none` has no knob here
- `popover` hides nothing, a `Range` measures the whole element around a text, the outline of an inline box lies under that of a block before it
- a `column-rule` in a box with a fixed height ends with the text, and `@keyframes` without `from` do not move a `background-position` that came with the shorthand

SVG
- a rotated filter crop

Fonts
- bold for fallback faces that have no bold file, families outside the font pack, Noto CJK
- Chrome 158 takes only the regular face of a family such as C059, whose files name no other weights, and other letters for the rest (`font-families`)
- text on a canvas has no right-to-left order, and `measureText` can be 0.001 to 0.002 px off: Chrome takes kerning at the full size and widths at a size cut to 1/64
- `@font-face { src: local(...) }` is read but not used. An installed variable font is drawn at the asked weight, where Chrome takes the nearest named one

WebGL
- on a graphics card: colors that lie halfway between two of 256 steps go down where SwiftShader goes up, edges are cut at 1/256 of a pixel and not at 1/16, and pictures are smoothed with other fractions. So grain made from a position on the screen has another pattern and the same look. Of 39 public pages at four moments, 37 stay at SSIM 0.996 or more against the processor. The other two have grain all over (`vfx-liquid-glass` 0.955, `vfx-text-cursor` 0.341 in one frame)
- WebGPU on macOS and arm64. Canvases in `display-p3` are shown as if they were sRGB

2D canvases
- `copy` inside a clip with soft edges: Chrome counts the coverage twice there, which makes up to 63 levels. `clearRect` inside one can be a level off
- the modes that Skia works out in floats (`color-dodge`, `soft-light`, `hue` and so on) take a faint color without rounding it first. After 30 faint draws ours was up to 30 levels off

Canvases that draw elements
- a canvas with `colorType: 'float16'` has its 16 bits only for pictures that are added up (`lighter`). What else is drawn on it is rounded to 8. Chrome adds up in half floats, which can lose a level that ours keeps
- `data-vfx-chain`, the effect chains in HyperFrames' runtime, which work on such pictures. No item of the registry uses them. `check` names them
- edges of turned shapes that the cut goes through: Skia cuts the outline first, so a few pixels are up to 19 levels off

Pictures
- the choice of smaller picture levels under half size, tiles whose gradient is scaled differently in x and y

Export
- HLS, HDR, encoding on a graphics card
- `check` has no lint, no motion assertions, no craft findings except blank stretches, no search for faces under text. `tests/export/README.md` lists what differs from HyperFrames, word by word
- `check` finds what lies under a point by boxes, not by shapes or rounded corners
- a few films are not the same to the last byte from one run to the next (`tools/twice`): single pixels are one level off, depending on which copy drew a frame, and the encoder of drafts then chooses other blocks. The frames differ by 45 to 80 dB
