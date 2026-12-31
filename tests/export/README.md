# The command line, next to HyperFrames 0.10.69

`tools/commands` tries the rows marked "tested", `tools/export` compares the films. The pages here are made for these tests: `page/` (a small page with variables), `scenes/` (three scenes without a fault), `faults/` (one of every fault, and one of many things the engine cannot do). `truth/` is what HyperFrames made of `page/`; `tools/export truth` makes it again.

## render

| Words | Same as HyperFrames |
|---|---|
| `render [folder or page]`, `-c`/`--composition`, `-o`/`--output`, the default path `renders/<name>_<date>_<time>.<ext>` | yes, tested |
| `-f`/`--fps`, whole or `30000/1001`; `29.97` is refused with the same words | yes, tested |
| `-q`/`--quality` draft, looks, standard, high, delivery | yes, the same encoder settings, tested |
| `--format` mp4, webm, mov, gif, png-sequence | yes, all with the same pixel format, tags, length and rate; alpha in all but mp4. Tested |
| `--codec h265`, `--resolution` (`1080p`, `4k`, `portrait`, ...) | yes, the page is drawn at the larger scale. 4k and 1080p tested |
| `--start`, `--end`, `--crf`, `--video-bitrate`, `--max-bitrate`, `--buffer-size`, `--keyframe-interval`, `--chroma-subsampling`, `--prores-profile`, `--gif-loop` | yes, tested except `--buffer-size` and `--gif-loop` |
| `--variables`, `--variables-file`, `--strict-variables`, `--batch`, `--batch-concurrency`, `--batch-fail-fast` | yes, tested except `--batch-fail-fast` |
| `--strict`, `--quiet`, `--json`, `-w`/`--workers` | yes, tested. `--strict` here also stops at anything the engine does not support |
| `--browser-gpu`, `--no-browser-gpu`, `--docker`, and `PRODUCER_BROWSER_GPU_MODE` in the environment | yes, for WebGL and WebGPU on Linux with x86-64. Without a word a graphics card is used for WebGL when it works out shaders like the processor, bit for bit, and for WebGPU always. `--browser-gpu` takes any card, the others take none. `PRODUCER_ALLOW_SOFTWARE_WEBGPU` is not needed: without a card the processor draws pages with `data-requires-webgpu`. Tested, and `tools/card` tries the rest |
| `--gpu` (encoding), `--sdr`, `--browser-timeout`, `--proxy` and the like | taken and ignored, with one line on stderr. Tested |

Only here: a film leaves its pieces in `~/.cache/bloodmotion`, and the next film takes the ones that show the same frames. After a change only the pieces around it are drawn and encoded again. `--no-cache` leaves nothing and takes nothing, `BLOODMOTION_CACHE` names another folder or says `off`. The folder keeps to 1 GB, or to a fifth of the free disk where that is less. `tools/again` tries all of that.

## check

`--json`, `--at`, `--range`, `--samples`, `--tolerance`, `--strict`, `--no-contrast`. Exit code 0 when nothing is wrong, 1 when something is, 2 for a wrong order.

Taken over, with the scripts and rules of HyperFrames: `page_error`, `console_error`, `console_warning`, every layout finding (`text_box_overflow`, `clipped_text`, `canvas_overflow`, `container_overflow`, `text_occluded`, `content_overlap`, safe zones and the others of its layout audit), `contrast_aa_failure`, `sweep_static`, `blank_span`. On `faults/` both programs name the same elements at the same moments.

Only here: `unsupported`, `supported`, and `ok` is also false when the picture or the sound will differ.

`check --snapshots` opens the page again to draw full frames at the first 12 distinct times in the reported layout errors and warnings. Two findings at one time share a PNG. Each run writes to a new folder under `.hyperframes/artifacts/snapshots/` in the project. Without any such times it writes nothing. The command prints the paths, or with `--json` gives the absolute paths in `snapshots.files` and the seconds in `snapshots.times` in the same order. A failure to save a picture goes to stderr and leaves the exit code of the check alone. Tested.

Run `bloodmotion check tests/export/overflow.html --at 0,0.5,1.5 --snapshots`. Both names extend beyond their blue boxes at all three times. Here is the first of the three pictures.

![Two names wider than their boxes](overflow.png)

HyperFrames takes pictures during the contrast pass and can crop around findings. Here `--no-contrast` still allows layout pictures and `snapshots.findingFiles` stays empty. Without `--snapshots` the report has no `snapshots` section.

Left out: `lint` (needs no engine, HyperFrames has it), the assertions of a `.motion.json`, `line_unread` and the other craft findings except `blank_span`, faces under text, turned and off-pivot parts, `audio_*` and `hdr`.

## snapshot

| Words | Same as HyperFrames |
|---|---|
| `--at`, `--range` with `--frames`, `--no-end`, `--keep`, `-o`, `--json`, `--timeout` | yes, tested |
| `--strict` | only here: exit code 1 at anything that `render --strict` stops at. The pictures are written all the same. Tested |
| `--review [--range]`: sheets of beats, seams and phone size | yes, the same names and JSON, tested. The sheets are drawn by this engine and do not have the same pixels |

## doctor

`doctor [--json]`: ffmpeg and its encoders, fonts, JavaScript, WebGL, WebGPU, the graphics card, memory and disk, in the JSON of HyperFrames. The rows about Chrome, Node and Docker are missing. Tested.

## Not here

`init`, `lint`, `preview`, `publish`, `catalog`, `add`, `tts`, `beats`, `transcribe`, `remove-background`. They do not render, and the skills go on calling HyperFrames for them.
