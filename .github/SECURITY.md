# Security

## Report a vulnerability

Report it privately through [GitHub Security Advisories](https://github.com/bikinmotion/bloodmotion/security/advisories/new). Please do not open a public issue. Say which version you use (`bloodmotion --version`), on which system, and add the smallest page or command that shows the problem and what somebody could do with it.

Only the latest release and `dev` get fixes.

## Rendering a page is running a program

bloodmotion runs the scripts of a page. **It is not a sandbox. Only render pages that you trust**, or run it in a container or a virtual machine that holds nothing private:

- A page can read every file that you can read, through `file://` addresses.
- Pictures and clips go through decoders written in C, such as ffmpeg.
- There is no limit on time or memory.
- The shaders of a page, of WebGL and of WebGPU, go to the driver of your graphics card when it has one that can draw them. `--no-browser-gpu` keeps them in a driver that only uses the processor.

## What counts as a vulnerability

- A page, a file name, a variable or a word on the command line that makes bloodmotion run a command or write outside of what it was asked to write.
- Memory errors in the C parts (`js/jsc.c`, `js/stack.c`, `gl/gl.c`, `gl/card.c`, `gl/gpu.c`, `gl/exact/`) or in the readers of fonts, pictures, sounds and MP4 files.
- Anything in the installers, the workflows or the releases that lets somebody change what others download.

## Check a download

The installers compare every file with `SHA256SUMS`. Releases after 0.2.0 also carry a proof that GitHub built them from this repository:

```sh
gh attestation verify bloodmotion-<version>-linux-x86_64.tar.gz -R bikinmotion/bloodmotion
```
