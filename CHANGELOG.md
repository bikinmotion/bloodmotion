# Changes

## Unreleased

- **Canvas patterns** now move with partial matrix transforms, including when a pattern is moved after being assigned to a fill or stroke. Previously it could disappear or stay in its old position.
- **Canvas transforms set with a matrix object** now move, scale and rotate drawings like the equivalent six-number calls. The object form could leave the drawing unchanged before.

- **`check` no longer calls text covered that shows.** It reported `text_occluded` for text in a layer with `pointer-events: none` when an element with a `clip-path` was on the page, and for text under a box that `clip-path: inset()` cuts away there.
- **`snapshot --strict` stops at what is missing.** It took the word and did nothing with it. Now it ends with exit code 1 when the page needs a file that is missing or something the engine cannot do, as `render --strict` does. The pictures are written all the same. And `snapshot` now also tells what only a later moment shows, which got lost when several processes shared the pictures.
- **Older Linux on x86-64, and processors without AVX2.** A second archive runs on Ubuntu 22.04, Debian 12 and others from glibc 2.35 on, and on virtual machines whose processor does not name AVX2. The installer takes it by itself. It draws the same pixels, for about a quarter more processor time. Pages with WebGPU still need glibc 2.38.
- **WebM and MOV with an older ffmpeg.** With ffmpeg 5.0 to 6.0 they lasted a fraction of a second, because these versions count time in another way when they join the pieces. With 4.4 (Ubuntu 22.04) they could not be made at all.
- **Hindi and other text in Devanagari** has its joined consonants, the reph over the letter it belongs to, and the vowel sign I before its consonant, as in Chrome. The Indic features of a font were never asked for and nothing put a syllable into the order it is drawn in.
- `letter-spacing` leaves Arabic and other joined scripts alone, as Chrome does. A caption that measured its words with a letter-spacing got another width than in Chrome and broke its line elsewhere.
- **Files from the web that left a full cache are fetched again.** When the cache was full, or the disk nearly so, fonts, pictures and clips from the web were taken out of it first, because they have the date of their server. The marks that say how long a file is good for stayed, so every later film went without these files, for up to a year. Now such a file is fetched again, and the parts of old films leave the cache first.
- **Soft edges of boxes, circles and clips** have the tones that they have in HyperFrames. Boxes in SVG and on canvases, thin frames, `overflow: hidden` and `clip-path` were up to 115 of 255 levels off along an edge when they lay at a fraction of a pixel, so thin lines and cards that move slowly looked a little different. Circles and round clips were up to 13 levels off in single pixels.
- **Filters that move or turn a picture** (`feOffset`, `drop-shadow`, a filter on a turned box) have the edges that they have in HyperFrames. A shift by parts of a pixel faded rows that stay whole there, and turned filters had edges that were soft twice.
- Repeated sides of a `border-image` lie as in Chrome, also when their pieces have no whole size.
- **What scripts set on tables, lists and forms shows.** `td.colSpan`, `ol.start`, `button.disabled`, `output.value` and about 260 other fields of elements changed nothing in the picture before. `insertRow`, `insertCell` and the others work too.
- **Form controls** follow `:disabled`, `:checked`, `:required`, `:read-only`, `:placeholder-shown` and their opposites, also when a script changes them. They look as in Chrome when they are switched off, and a `<meter>` is green, yellow or red.
- **Tables whose cells share their borders** (`border-collapse: collapse`) have the lines that they have in HyperFrames. In a grid or a flex box those lines had become as thick as they were long. The ground of a row shows in its cells only.
- The margin of an inline box needs room at the end of a line, so lines break at the same word as in Chrome.
- **Colors between two keys** of an animation mix in Oklab when one of them is `oklch()`, `color-mix()`, `color()` or another of the new kinds, as in Chrome. They mixed in sRGB before, which was up to 48 of 255 levels off. `currentcolor` in a key is the color of the element. It gave a wrong color before. And where an animation moves `color`, all that is mixed from `currentcolor` moves with it.
- Colors with a fraction of opacity (`rgba(0, 0, 0, .35)`) have the level that they have in Chrome, on canvases too, and `getComputedStyle` and `fillStyle` print them as there. `hwb(from ...)`, `hwb()` with plain numbers and `color(from ... display-p3 ...)` are read right.
- **Pictures on 2D canvases** that lie at a fraction of a pixel are cut on whole pixels as in Chrome, also parts of pictures, SVG files, and a canvas that shows itself. Faint colors and blend modes on canvases are rounded as there, which adds up in trails and glows that draw the same thing many times.
- A mask over a `backdrop-filter` gives the same tones as in Chrome.
- **What grows under `will-change` is as soft as in HyperFrames.** Chrome fills such a layer once, as large as it is when it first shows, and only stretches it from then on. Letters on it glide in place of jumping from pixel to pixel.
- **Large blurs that stand still** look as in HyperFrames, which draws them ahead at a smaller size.
- **Glass** (`backdrop-filter`) has the colors that it has in Chrome, step for step, also where it fades or has a mask, and what lies behind it is no longer cut by clips around it. It ends on the same pixels as there when it lies between two, grows or turns, where its edge could be a whole pixel off, and the `filter` of the element goes over it as well.
- **Layers and groups that turn, grow, fade or move by parts of a pixel** are put together as Chrome does it: which of them are drawn on a picture of their own first, how their pixels are mixed, where they end, and how often they are rounded. Edges of layers that only grow or shrink were up to 183 of 255 levels off, those of turned cards up to 100, and what fades a level or two all over.
- **Cards with a filter that are turned or scaled** have the edges and letters that they have in HyperFrames, also when the filter does nothing any more (`blur(0)`, with which most tweens of a blur end) or may only come (`will-change: filter`). Edges of such cards were up to 149 of 255 levels off, and letters on scaled ones mixed with the pixels beside them.
- **Round borders** have the edges and tones that they have in Chrome, in every width, also `ridge`, `groove`, `inset`, `outset` and `double`, and on cards with a border one can see through.
- **Letters** have the edges that they have in Chrome: their points stand where its font scaler puts them. Clips inside each other with nothing drawn between them cut once, so an edge that both have is no longer fainter.
- **Gradients** begin their fine pattern where Chrome begins it, in every layer, group and tile. Hard stops fall on the same pixels.
- **Grids, dots and other patterns that repeat** have the levels that they have in Chrome. See-through ones were a level off over the whole of their ground. Gradients in percent, in the content of a box and in masks lie on the same pixels as there when their box lies between two.
- **Shadows** of cards that lie between pixels, or grow, were up to 41 of 255 levels off at their edges.
- **Text in SVG**: `textPath`, `textLength`, `dy` and `rotate`, baselines, anchors and right to left stand as in Chrome.
- **HTML written inside `<svg>` shows.** A `<div>`, `<p>`, `<span>`, `<img>` or another of 44 tags inside a drawing disappeared without a word. It now stands behind the drawing, as in a browser, and so does everything that follows it.
- A drawing with more than about 200 groups inside each other no longer ends the program.
- **Scenes that start late inside a plain wrapper** no longer end the program or come out tiny. Pictures in anything that is hidden at first have their right size when they show, and tweens in it start from the real values.
- **Lines on text**, dotted, dashed, wavy or double, make way for letters as in Chrome. A line on a box now shows on the blocks, lists, cells and flex items inside it too. It lies where Chrome puts it and is as thick, also where the text is smaller, raised or lowered, and a wave goes on from one piece of text to the next. `text-underline-position: from-font` is read. Letters with a space between them no longer join.
- **Text made of several pieces** stands where it stands in Chrome. Pieces after the first were up to a quarter of a pixel off, and text beside something raised could lie on another row.
- **Pictures** with round corners, with `object-fit` or with a color behind them have the edges that they have in Chrome when they lie between pixels, and `overflow: visible` lets a picture reach out of its box. A `clip-path` that is a box no longer makes the edge of the card around it fainter, and round clips that are turned have the tones of Chrome.
- **Lines that draw themselves** (`stroke-dasharray` with `stroke-dashoffset`) show the dot at their end that Chrome shows while they wait, and dots and dashes have hard edges where Chrome draws them as boxes. Arcs of SVG paths have the edges of Chrome.
- A link without `href` looks like the text around it, as in a browser.
- **CSS**: variables made of other variables, `font` with all it resets, `color-mix()` and colors in every space, margins that touch, lines with nothing in them, `<wbr>`, the smallest size of grid items. A value that makes no sense no longer takes the place of a good one.
- **Scripts**: `getComputedStyle` lists and knows every property that Chrome knows. Loops of the page's own, timers and tweens that a function in a timeline starts run as in a HyperFrames render, whichever frame a process begins with. `innerText`, money without hundredths and points along a path come out as in Chrome.
- **SVG files** are drawn on canvases, in `<image>`, as masks on shapes and as WebGL textures, at the size that Chrome gives them.
- The report of `check` names a clip that cannot be read as `not readable: clip.mp4`. The first letter was missing.
- `NOTICE.md` says from which package of Ubuntu JavaScriptCore comes, with its checksums and its source.
- **Pages that wait for `window.__renderReady`** before they draw are no longer blank ([#62](https://github.com/bikinmotion/bloodmotion/issues/62)). HyperFrames sets it before the first frame, and nothing set it here.

## 0.5.0

- **Windows without WSL2.** `bloodmotion.exe` runs by itself on Windows 10 and 11 on x86-64. The same line in PowerShell installs it, and it takes the place of the command that went through WSL2. It needs ffmpeg for Windows: `winget install Gyan.FFmpeg`. WebGL is drawn there by the same ANGLE and SwiftShader as on Linux. A graphics card is not used yet, and WebGPU is not drawn. Pages find the fonts of Windows, so a page that names Arial or `sans-serif` is drawn with the Arial of Windows, as in Chrome there. Emoji are Google's, as on Linux and macOS. So far it was tried on the Windows machines of GitHub, and not yet on a computer at home.
- **Starts on Arch Linux** and others that come without `libselinux.so.1`. The library is part of the download now ([#18](https://github.com/bikinmotion/bloodmotion/issues/18)).
- **Canvases that draw HTML elements** (`drawElementImage`, HTML in Canvas) work as in the Chrome of HyperFrames: `<canvas content="drawable">` with `drawable` on the element, on 2D canvases, in WebGL and WebGPU textures, with the `paint` event, `captureElementImage` and the calls that say where an element stands. The phone of HyperFrames' catalog (`vfx-iphone-device`) shows its screen now: 0.9999 against HyperFrames where it was 0.894. Pages with the older `layoutsubtree` get the same error as in HyperFrames.
- **Motion blur by capture** (`data-motion-blur-tier="capture"`) turns and stretches with what moves, and adds up its pictures with 16 bits. Before, such a film got the blur by filter.
- A page that puts its picture together by itself after the paint (`__hf_page_composite_resolve`), such as `filmed-screen` of the catalog on a drawn canvas, comes out as in HyperFrames. It showed nothing before, and `check` did not say so.
- Shapes that are cut or drawn without soft edges take the pixels that Skia takes.
- Rules of stylesheets have the classes and fields that they have in Chrome (`CSSMediaRule`, `CSSLayerBlockRule`, `CSSImportRule` and so on), nested ones too.
- `check` names effect chains (`data-vfx-chain`), which this program cannot do.
- **Fonts that a script brings as bytes** (`new FontFace(name, buffer)`, as `@remotion/google-fonts` does) are drawn, and `unicodeRange` and the other settings of a `FontFace` count.
- **Rules that look at the style of an element** (`[style*="--mark"]`) see what a script has set. On pages made with React they never held.
- Buttons, and boxes beside floats, are as wide as in Chrome. Spaces that are kept hang over the end of a line, a closed `<dialog>` does not show, and `:scope` is the element that asks.
- An element whose text a script takes away holds nothing, `url(#id)` finds only what is in the page, and the variables of an element no longer end up in those of the page.
- A picture of one or two pixels can be drawn much larger. The program stopped there.
- `render --progress` tells how many frames are drawn while it works.
- **Films that somebody else made** can be kept to their own folder: with `BM_INSIDE=<folder>` their pages read that folder, the font pack and the web, and no other file and no server of this computer or its network.
- Programs written in Blood can use a page as their interface, without scripts.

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
