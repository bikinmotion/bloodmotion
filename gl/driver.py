"""Builds the WebGL driver in gl/driver on Modal: ANGLE and SwiftShader from the sources Chrome 158.0.8127.107 was built from, so that a page draws the same pixels here as in HyperFrames.
gl/driver.py          builds it and puts the files into gl/driver (5 minutes the first time, for the sources, then 2)
gl/driver.py '<cmd>'  runs a command in the folder of the sources, to look something up
Needs an account of Modal, whose machines do the building, and a Python with the modal package."""
import base64, io, os, subprocess, sys, tarfile, time
import modal

ANGLE = "5325970247c108762b103c803fda46d81ce23c67"
DROP = ["third_party/VK-GL-CTS/src", "third_party/OpenCL-CTS/src", "third_party/OpenCL-Docs/src", "third_party/llvm/src", "third_party/dawn", "third_party/mesa/src", "third_party/catapult", "third_party/gles1_conform", "third_party/cherry", "third_party/clspv/src", "third_party/meson", "third_party/perfetto", "third_party/lunarg-vulkantools/src"]
GCLIENT = f'''solutions = [{{"name": ".", "url": "https://chromium.googlesource.com/angle/angle.git", "deps_file": "DEPS", "managed": False, "custom_vars": {{"checkout_angle_mesa": False}}, "custom_deps": {{{", ".join(f'"{d}": None' for d in DROP)}}}}}]\n'''
img = (modal.Image.from_registry("ubuntu:24.04", add_python="3.12")
  .apt_install("git", "curl", "ca-certificates", "python3", "xz-utils", "lsb-release", "file", "pkg-config", "patchelf", "binutils", "unzip", "procps")
  .run_commands("git clone --depth 1 https://chromium.googlesource.com/chromium/tools/depot_tools.git /depot", "mkdir -p /angle")
  .env({"PATH": "/depot:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin", "DEPOT_TOOLS_UPDATE": "0", "HOME": "/root"})
  .run_commands("/depot/ensure_bootstrap > /dev/null 2>&1; true", "git config --global user.email a@b.c && git config --global user.name a",
    f"cd /angle && git init -q && git remote add origin https://chromium.googlesource.com/angle/angle.git && git fetch -q --depth 1 origin {ANGLE} && git checkout -q FETCH_HEAD",
    f"cd /angle && echo {base64.b64encode(GCLIENT.encode()).decode()} | base64 -d > .gclient && gclient sync -D --no-history --shallow --nohooks -j 16 2>&1 | tail -5",
    "cd /angle && gclient runhooks 2>&1 | tail -15; du -sh /angle; ls /angle/third_party/SwiftShader | head -3")
  .run_commands("cd /angle && gclient runhooks 2>&1 | tail -5; test -d build/linux/debian_bullseye_amd64-sysroot && test -d third_party/rust-toolchain"))
FILES = ["libEGL.so", "libGLESv2.so", "libvk_swiftshader.so", "libvulkan.so.1", "vk_swiftshader_icd.json"]
# What differs from Chrome's own build, with the same pictures:
# - With BM_GL_ALONE=1 the libraries start no thread. A process that draws can then split, and its copies go on where it stood.
# - Shaders are compiled by LLVM and not by Subzero, which makes heavy ones up to 1.7 times faster. Subzero never joins a multiplication and an addition, which rounds once instead of twice, so LLVM must not either.
# And what only a build inside of Chrome's sources has is taken over: the finer filtering of textures. Without it a smoothed 8 bit texture is off by up to 5 / 65536.
EDIT = r'''
def sub(f, a, b, n=1):
    s = open(f).read(); assert s.count(a) == n, (f, s.count(a), a[:80]); open(f, "w").write(s.replace(a, b))
S = "third_party/SwiftShader/src/"
ALONE = 'const char *alone = getenv("BM_GL_ALONE"); alone && *alone == \'1\''
sub(S + "System/SwiftConfig.cpp", "\tcfg.setWorkerThreadCount(threadCount);\n", "\tcfg.setWorkerThreadCount(threadCount);\n\tif(" + ALONE + ") { cfg.setWorkerThreadCount(0); }\n")
s = open(S + "System/SwiftConfig.cpp").read(); i = s.index("#include"); open(S + "System/SwiftConfig.cpp", "w").write(s[:i] + "#include <cstdlib>\n" + s[i:])
sub(S + "Vulkan/VkQueue.hpp", "\tstd::thread queueThread;\n", "\tstd::thread queueThread;\n\t// Set when there is no thread: the work is done where it is handed in.\n\tmarl::Scheduler *own = nullptr;\n\tvoid put(const Task &task);\n")
Q = S + "Vulkan/VkQueue.cpp"
sub(Q, "\tqueueThread = std::thread(&Queue::taskLoop, this, scheduler);\n", "\tif(" + ALONE + ") { own = scheduler; }\n\telse { queueThread = std::thread(&Queue::taskLoop, this, scheduler); }\n")
sub(Q, "Queue::~Queue()\n{\n", """void Queue::put(const Task &task)
{
	if(!own)
	{
		pending.put(task);
		return;
	}
	if(!marl::Scheduler::get()) { own->bind(); }
	const unsigned int mode = _mm_getcsr();
	sw::CPUID::setFlushToZero(true);
	sw::CPUID::setDenormalsAreZero(true);
	submitQueue(task);
	renderer->synchronize();
	_mm_setcsr(mode);
}

Queue::~Queue()
{
	if(own)
	{
		garbageCollect();
		return;
	}

""")
s = open(Q).read(); i = s.index("Queue::~Queue()"); s = s[:i] + s[i:].replace("\tpending.put(task);\n\n\treturn VK_SUCCESS;", "\tput(task);\n\n\treturn VK_SUCCESS;", 1).replace("\ttask.events = event;\n\tpending.put(task);\n", "\ttask.events = event;\n\tput(task);\n", 1)
assert s.count("\tput(task);") == 2; s = s.replace("#include <cstring>\n", "#include <cstdlib>\n#include <cstring>\n#include <xmmintrin.h>\n#include \"System/CPUID.hpp\"\n", 1); open(Q, "w").write(s)
sub("src/libANGLE/renderer/vulkan/CommandQueue.cpp", "    mTaskThread = std::thread(&CleanUpThread::processTasks, this);\n", "    if (" + ALONE + ") return angle::Result::Continue;\n    mTaskThread = std::thread(&CleanUpThread::processTasks, this);\n")
sub("src/libANGLE/renderer/vulkan/vk_renderer.cpp", "    ANGLE_FEATURE_CONDITION(&mFeatures, asyncGarbageCleanup, true);\n", "    const char *alone = getenv(\"BM_GL_ALONE\");\n    ANGLE_FEATURE_CONDITION(&mFeatures, asyncGarbageCleanup, !(alone && *alone == '1'));\n")
sub("src/common/WorkerThread.cpp", "    std::shared_ptr<WorkerThreadPool> pool(nullptr);\n", "    if (" + ALONE + ") return std::make_shared<SingleThreadedWorkerPool>();\n    std::shared_ptr<WorkerThreadPool> pool(nullptr);\n")
sub(S + "Reactor/LLVMJIT.cpp", "\t\tauto dataLayout = jitTargetMachineBuilder.getDefaultDataLayoutForTarget();\n", "\t\tjitTargetMachineBuilder.getOptions().AllowFPOpFusion = llvm::FPOpFusion::Strict;\n\t\tauto dataLayout = jitTargetMachineBuilder.getDefaultDataLayoutForTarget();\n")
f = S + "Reactor/LLVMReactor.cpp"; s = open(f).read(); i = s.index("bool Caps::fmaIsFast()"); j = s.index("\n}", i); open(f, "w").write(s[:i] + "bool Caps::fmaIsFast()\n{\n\treturn false;" + s[j:])
sub(S + "Vulkan/BUILD.gn", "  if (build_with_chromium) {\n    # Chromium requires higher precision filtering", "  if (true) {\n    # Chromium requires higher precision filtering")
print("edited")
'''
ARGS = '''
is_debug=false
is_component_build=false
is_official_build=false
symbol_level=0
dcheck_always_on=false
angle_assert_always_on=false
target_cpu="x64"
use_siso=false
use_remoteexec=false
treat_warnings_as_errors=false
angle_build_tests=false
angle_enable_gl=false
angle_enable_gl_desktop_backend=false
angle_enable_null=false
angle_enable_wgpu=false
angle_enable_vulkan=true
angle_enable_swiftshader=true
angle_enable_vulkan_validation_layers=false
angle_enable_essl=false
angle_enable_glsl=false
angle_use_x11=false
angle_use_wayland=false
angle_use_vulkan_display=true
angle_has_frame_capture=false
angle_enable_perfetto=false
use_swiftshader_with_subzero=false
'''

app = modal.App("bloodmotion-gl-driver", image=img)

@app.function(cpu=(1, 4), memory=(1024, 8192), timeout=900)
def look(cmd):
    p = subprocess.run(["bash", "-c", cmd], cwd="/angle", capture_output=True, text=True, errors="replace"); return p.stdout + p.stderr

@app.function(cpu=(16, 40), memory=(16384, 65536), timeout=3000)
def build(edit, args):
    s = time.time(); subprocess.run([sys.executable, "-c", edit], cwd="/angle", check=True)
    os.makedirs("/angle/out/R", exist_ok=True); open("/angle/out/R/args.gn", "w").write(args)
    p = subprocess.run(["bash", "-c", f"gn gen out/R 2>&1 | head -40 && third_party/ninja/ninja -C out/R {' '.join(FILES)} 2>&1 | tail -40 && cd out/R && strip *.so *.so.1"], cwd="/angle", capture_output=True, text=True)
    b = io.BytesIO(); t = tarfile.open(fileobj=b, mode="w:gz"); have = [f for f in FILES if os.path.exists("/angle/out/R/" + f)]
    for f in have: t.add("/angle/out/R/" + f, f)
    t.close(); return b.getvalue(), p.stdout + p.stderr + f"\n{len(have)} of {len(FILES)} files, {time.time() - s:.0f} s"

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__)) + "/driver"
    with modal.enable_output(), app.run():
        if len(sys.argv) > 1: print(look.remote(sys.argv[1])); sys.exit()
        data, log = build.remote(EDIT, ARGS)
    print(log[-6000:]); os.makedirs(here, exist_ok=True); tarfile.open(fileobj=io.BytesIO(data)).extractall(here, filter="data")
