# Changes

## 0.5.0

- **Windows without WSL2.** `bloodmotion.exe` runs by itself on Windows 10 and 11 on x86-64. The same line in PowerShell installs it, and it takes the place of the command that went through WSL2. It needs ffmpeg for Windows: `winget install Gyan.FFmpeg`. WebGL is drawn there by the same ANGLE and SwiftShader as on Linux. A graphics card is not used yet, and WebGPU is not drawn. Pages find the fonts of Windows, so a page that names Arial or `sans-serif` is drawn with the Arial of Windows, as in Chrome there. Emoji are Google's, as on Linux and macOS.

## 0.4.1

- **Smoothed textures in WebGL** come out with the last bits that they have in HyperFrames. They were off by up to 5 / 65536, which shows where a shader makes small steps large.
- **Containers that may use only a part of the processors** (`docker run --cpus`, or a machine that is rented out in parts) get as many drawing processes as that part has, not as many as the whole machine. On a machine with 128 processors of which 15 may be used, a film of 8 seconds took 3.9 seconds in place of 8.3 as a draft, and 6.2 in place of 12.4 at `standard`. `doctor` says the number too ([#8](https://github.com/bikinmotion/bloodmotion/pull/8)).

## 0.4.0

- **WebGL on a graphics card**, on Linux with x86-64. A card is used by itself when it works out shaders like the processor, bit for bit. All six cards of NVIDIA that were tried do, from the GTX 1060 to the RTX 5070 Ti. 39 public WebGL pages took 38 seconds in place of 288. `--browser-gpu`, `--no-browser-gpu` and `--docker` mean what they mean in HyperFrames, and `doctor` tells about the card. When a card gives up in the middle, the film is made anew without it.
- **WebGPU**, on Linux with x86-64, also for three.js. It runs on Dawn, the library that Chrome has for it, which is part of the download. The 36 shader pages of HyperFrames' catalog come out with the same bytes as in HyperFrames, on a graphics card and without one. Without a card the processor draws pages that have `data-requires-webgpu` on their root, which takes longer. `doctor` says who draws.
- Textures made of see-through pictures, and of an `ImageBitmap`, have the colors that they have in Chrome.
- A page that waits for a timer in the middle of a frame gets it, instead of losing the frame.
- `URLSearchParams` is complete, and a change of `searchParams` changes the address it belongs to.
- `check` names canvases that draw the elements inside them (`drawElementImage`), which this program cannot do yet.
- A film no longer waits up to five minutes for a file from the web when an earlier render was stopped while it fetched that file.
- A cache folder where nothing can be written, as for a user without a home, no longer makes a render fail or wait forever.
- **Machines that count every byte a program sets aside** (`vm.overcommit_memory=2`) render too. JavaScriptCore set 5 GB aside in each process there, and renders ended with "A drawing process ended", or took more than twice as long because few processes had room.
- **Mistakes in WebGL calls are answered as in Chrome.** A call that asks for more than its picture, array or buffer holds gets the same error there and does nothing. The program looks at every size in a call first now, so this version is worth taking, above all for those who render pages they did not write.
- A part of a picture that is turned over on its way into a WebGL texture is the part that Chrome takes.
- The first draw with indices on an antialiased canvas no longer leaves an error behind that the page did not make.

## 0.3.0

- **WebGL looks as in HyperFrames.** On Linux with x86-64 it is drawn by ANGLE and SwiftShader, built from the sources of the Chrome that HyperFrames uses. The driver is part of the download. Elsewhere the EGL of the system draws, as before.
- **Files from the web.** Pictures, clips, sounds, scripts, stylesheets and fonts behind an `http` address are fetched when they are needed and kept in `~/.cache/bloodmotion`. A font family that neither the page nor the font pack has comes from Google Fonts.
- **Scripts start in the order of a HyperFrames render**, and clips without a size get that of the film.
- **Filters** inside turned boxes and turned filters, masks over a backdrop, cards seen from the side, and boxes that overlap in 3D are drawn as in Chrome.
- **Letters on canvases, in frames and in SVG picture files** are hinted as in Chrome, so particles made out of such letters stand where they do there. All letters have the edges Skia gives them.
- **Gradients** have the same fine steps as in Chrome, pixel for pixel, also inside filters. Repeated ones that are made smaller by different amounts across and down stay as crisp as there.
- **Spread lines** (`text-align: justify`) get wider between the letters of Chinese and Japanese too, and the small letters of `<ruby>` take the free room above their line.
- **Length and size of a film** are read as HyperFrames reads them, also when the page leaves them out.
- Fewer processes when memory is short, and a process leaves in the middle of its work before memory runs out.
- **Pages that build many elements by script open faster.** Adding 10,000 circles one by one takes 0.11 seconds instead of 0.43, and 100,000 take 0.9 seconds instead of more than 80.
- **Shadows and blurs on things that turn** are drawn faster. A film of eight turning cards with shadows takes about a sixth less time.
- **All pieces of a film begin at once.** A film of 15 seconds takes up to 9 % less time, as no encoder starts late.
- **One drawing process per real core** on Linux machines with eight cores or more and two threads per core. Memory is the limit there, and more processes only waited for it. `--workers` still sets any number.

## 0.2.1

- Variables reach the page: `data-var-text`, `data-var-src` and variables as CSS (`var(--text)`) follow HyperFrames, on the page and in sub-compositions ([#4](https://github.com/bikinmotion/bloodmotion/issues/4)).
- An `<iframe>` shows its page when a script sets `src` or `srcdoc` later, or adds the frame through `innerHTML` or inside another element ([#5](https://github.com/bikinmotion/bloodmotion/issues/5)).
- `check` tells iframes apart. One that opened and has no scripts no longer fails the check, one with scripts may differ, and one that did not open is named with its address.
- The files of a release carry a proof that GitHub built them from this repository: `gh attestation verify <file> -R bikinmotion/bloodmotion`.

## 0.2.0

bloodmotion now runs on Linux (x86-64 and arm64), on macOS with Apple silicon, and on Windows through WSL2.

- One line installs it: `curl -fsSL https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.sh | sh`. On Windows, in PowerShell: `irm https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1 | iex`.
- A skill for coding agents, in `skills/bloodmotion/SKILL.md`.
- `doctor` gives its hints for the system it runs on.
- The licence is Apache-2.0.

Not there yet: pages with WebGL on macOS, Macs with an Intel processor, and a Windows program without WSL2.

## 0.1.0

The first version, for Ubuntu 24.04 on x86-64.
