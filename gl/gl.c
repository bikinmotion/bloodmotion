/* WebGL on a GLES driver. The page writes its calls into one buffer; near_run replays the buffer and answers the last call when that one asks something.
   EGL and GLES are opened on the first context, so pages without WebGL never load them. card.c, at the end, sends the same calls to a process that holds a graphics card.
   There one thread works for each page, so everything that belongs to a page is kept per thread. */
#define _GNU_SOURCE
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GLES3/gl32.h>
#include <GLES2/gl2ext.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#ifdef _WIN32
#include "win.h"
#define LIB(name) name ".dll"
#else
#include <dirent.h>
#include <dlfcn.h>
#include <unistd.h>
#define LIB(name) name ".so"
static int64_t program_folder(char *to, size_t n) { int64_t k = readlink("/proc/self/exe", to, n); while (k > 0 && to[k - 1] != '/') k--; return k; }
static double worked(void) { struct timespec t; clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }
#endif

#define GL_FUNCTIONS(X) \
    X(ActiveTexture) X(AttachShader) X(BeginQuery) X(BeginTransformFeedback) X(BindAttribLocation) X(BindBuffer) X(BindBufferBase) X(BindBufferRange) X(BindFramebuffer) X(BindRenderbuffer) \
    X(BindSampler) X(BindTexture) X(BindTransformFeedback) X(BindVertexArray) X(BlendColor) X(BlendEquationSeparate) X(BlendFuncSeparate) X(BlendEquationSeparatei) X(BlendFuncSeparatei) \
    X(BlitFramebuffer) X(BufferData) X(BufferSubData) X(CheckFramebufferStatus) X(Clear) X(ClearBufferfi) X(ClearBufferfv) X(ClearBufferiv) X(ClearBufferuiv) X(ClearColor) X(ClearDepthf) \
    X(ClearStencil) X(ColorMask) X(ColorMaski) X(CompileShader) X(CompressedTexImage2D) X(CompressedTexImage3D) X(CompressedTexSubImage2D) X(CompressedTexSubImage3D) X(CopyBufferSubData) \
    X(CopyTexImage2D) X(CopyTexSubImage2D) X(CopyTexSubImage3D) X(CreateProgram) X(CreateShader) X(CullFace) X(DeleteBuffers) X(DeleteFramebuffers) X(DeleteProgram) X(DeleteQueries) \
    X(DeleteRenderbuffers) X(DeleteSamplers) X(DeleteShader) X(DeleteTextures) X(DeleteTransformFeedbacks) X(DeleteVertexArrays) X(DepthFunc) X(DepthMask) X(DepthRangef) X(DetachShader) \
    X(Disable) X(DisableVertexAttribArray) X(Disablei) X(DrawArrays) X(DrawArraysInstanced) X(DrawBuffers) X(DrawElements) X(DrawElementsInstanced) X(Enable) X(EnableVertexAttribArray) X(Enablei) \
    X(EndQuery) X(EndTransformFeedback) X(Finish) X(FramebufferRenderbuffer) X(FramebufferTexture2D) X(FramebufferTextureLayer) X(FrontFace) X(GenBuffers) X(GenFramebuffers) X(GenQueries) \
    X(GenRenderbuffers) X(GenSamplers) X(GenTextures) X(GenTransformFeedbacks) X(GenVertexArrays) X(GenerateMipmap) X(GetActiveAttrib) X(GetActiveUniform) X(GetActiveUniformBlockName) \
    X(GetActiveUniformBlockiv) X(GetActiveUniformsiv) X(GetAttribLocation) X(GetBooleanv) X(GetBufferParameteriv) X(GetError) X(GetFloatv) X(GetFragDataLocation) \
    X(GetFramebufferAttachmentParameteriv) X(GetIntegeri_v) X(GetIntegerv) X(GetInternalformativ) X(GetProgramInfoLog) X(GetProgramiv) X(GetQueryObjectuiv) X(GetRenderbufferParameteriv) \
    X(GetSamplerParameterfv) X(GetShaderInfoLog) X(GetShaderiv) X(GetString) X(GetTexParameterfv) X(GetTransformFeedbackVarying) X(GetUniformfv) X(GetUniformiv) X(GetUniformLocation) \
    X(GetVertexAttribfv) X(GetVertexAttribPointerv) X(Hint) X(InvalidateFramebuffer) X(InvalidateSubFramebuffer) X(IsEnabled) X(LineWidth) X(LinkProgram) X(MapBufferRange) X(PauseTransformFeedback) \
    X(PixelStorei) X(PolygonOffset) X(ReadBuffer) X(ReadPixels) X(RenderbufferStorage) X(RenderbufferStorageMultisample) X(ResumeTransformFeedback) X(SampleCoverage) X(SamplerParameterf) \
    X(SamplerParameteri) X(Scissor) X(ShaderSource) X(StencilFuncSeparate) X(StencilMaskSeparate) X(StencilOpSeparate) X(TexImage2D) X(TexImage3D) X(TexParameterf) X(TexParameteri) X(TexStorage2D) \
    X(TexStorage3D) X(TexSubImage2D) X(TexSubImage3D) X(TransformFeedbackVaryings) X(Uniform1fv) X(Uniform1iv) X(Uniform1uiv) X(Uniform2fv) X(Uniform2iv) X(Uniform2uiv) X(Uniform3fv) X(Uniform3iv) \
    X(Uniform3uiv) X(Uniform4fv) X(Uniform4iv) X(Uniform4uiv) X(UniformBlockBinding) X(UniformMatrix2fv) X(UniformMatrix2x3fv) X(UniformMatrix2x4fv) X(UniformMatrix3fv) X(UniformMatrix3x2fv) \
    X(UniformMatrix3x4fv) X(UniformMatrix4fv) X(UniformMatrix4x2fv) X(UniformMatrix4x3fv) X(UnmapBuffer) X(UseProgram) X(ValidateProgram) X(VertexAttrib4fv) X(VertexAttribDivisor) X(VertexAttribI4iv) \
    X(VertexAttribI4uiv) X(VertexAttribIPointer) X(VertexAttribPointer) X(Viewport)
#define EGL_FUNCTIONS(X) X(GetProcAddress) X(QueryString) X(Initialize) X(BindAPI) X(CreateContext) X(DestroyContext) X(MakeCurrent) X(GetCurrentContext) X(ReleaseThread)

#define FIELD(n) __typeof__(gl##n) *n;
static struct { GL_FUNCTIONS(FIELD) PFNGLCLIPCONTROLEXTPROC ClipControl; PFNGLGETGRAPHICSRESETSTATUSEXTPROC GetGraphicsResetStatus; } gl;
#undef FIELD
#define FIELD(n) __typeof__(egl##n) *n;
static struct { EGL_FUNCTIONS(FIELD) } egl;

enum { NO_KIND, BUFFER, TEXTURE, FRAMEBUFFER, RENDERBUFFER, VERTEX_ARRAY, PROGRAM, SHADER, SAMPLER, QUERY, FEEDBACK };
enum { ALPHA = 1, DEPTH = 2, STENCIL = 4, SMOOTH = 8, PREMULTIPLIED = 16, KEEP = 32, TWO = 64 };
/* Where the pixels of a texture upload come from. PICTURE is what the host attached, premultiplied. IMAGE_DATA is straight RGBA in the buffer. */
enum { NOTHING, ARRAY, BOUND_BUFFER, PICTURE, IMAGE_DATA };
/* No picture is wider or higher than this. */
enum { LARGEST = 1 << 16 };
/* For sums of sizes that a page made up. */
typedef __int128 Wide;
/* The bytes of a row with what fills it up to a multiple of `align`. Both factors of `n` are small enough for 64 bits, and the runtime of Windows cannot divide more. */
static Wide row_of(int64_t n, int align) { return (Wide)((n + align - 1) / align) * align; }

typedef struct {
    uint32_t id; EGLContext egl;
    int w, h, flags;
    /* The drawing buffer: `fbo` is drawn to, `flat` is read from. They are the same without antialiasing. */
    GLuint fbo, flat, color, depth, flat_color;
    GLuint draw, read;
    int has_store, stale, fresh, drawn, unresolved;
    /* An antialiased canvas has four samples for every pixel in `fbo` and one in `flat`. Most pages only lay pictures over the whole canvas, and then the four are always the same.
       While `even` is set the picture is in `flat` alone. The first shape with an edge inside a pixel moves it over to `fbo`. `owed` says that a clear with `tint` still has to be
       done, `deep` the same for depth and stencil. `mixed` counts down after a picture had to be moved that was more than a clear, `watched` counts running queries. */
    int even, owed, deep, has_smooth, mixed, watched, parted, mark; float tint[4], far;
    GLuint feedback, corners, spreader, spreader_vao; int32_t using;
    struct { GLuint name; uint8_t kind, tells; } *names; uint32_t n_names;
    int align, row, skip_x, skip_y, rows, skip_z, flip, premultiply;
    /* `loose`: this driver does not look itself whether corners and indices come from a buffer. */
    int loose;
    GLenum mistake;
} Ctx;
static __thread Ctx *all[256];
static __thread int n_all;
static EGLDisplay screen;
static int can_flip, soft, same;
/* Set in the process that holds a card: that it is one, and whether the driver in it is that of the card. */
static int holds, on_card;

static __thread uint8_t *reply; static __thread size_t reply_len, reply_cap;
/* Room for what a question gets, filled with zeros, and some more behind it. */
static void *answer(size_t n) {
    if (n + 4096 > reply_cap) { reply_cap = n + n / 2 + 4096; if (!(reply = realloc(reply, reply_cap))) { fprintf(stderr, "No memory left for WebGL.\n"); _exit(1); } }
    reply_len = n;
    return memset(reply, 0, n);
}
/* A mistake of the page that was found before the driver saw it. */
static int wrong(Ctx *c, GLenum e) { if (!c->mistake) c->mistake = e; return 0; }

static int has(const char *list, const char *word) {
    size_t n = strlen(word);
    for (const char *p = list; p && (p = strstr(p, word)); p += n) if ((p == list || p[-1] == ' ') && (p[n] == ' ' || !p[n])) return 1;
    return 0;
}
static int start(EGLDisplay d) { return d && egl.Initialize(d, NULL, NULL) && has(egl.QueryString(d, EGL_EXTENSIONS), "EGL_KHR_surfaceless_context") && has(egl.QueryString(d, EGL_EXTENSIONS), "EGL_KHR_no_config_context"); }
/* The software driver that Chrome itself draws WebGL with: ANGLE on SwiftShader. Or the same ANGLE on a graphics card, where not every driver can do what Chrome names as window system. */
static EGLDisplay browser_screen(void) {
    PFNEGLGETPLATFORMDISPLAYEXTPROC display = (void *)egl.GetProcAddress("eglGetPlatformDisplayEXT");
    EGLint how[] = { 0x3203 /* type */, 0x3450 /* Vulkan */, 0x3209 /* device */, on_card ? 0x320A /* hardware */ : 0x3487 /* SwiftShader */, 0x348F /* window system */, on_card ? EGL_PLATFORM_SURFACELESS_MESA : 0x34A5 /* none */, EGL_NONE };
    EGLDisplay d = display ? display(0x3202 /* EGL_PLATFORM_ANGLE_ANGLE */, EGL_DEFAULT_DISPLAY, how) : NULL;
    return start(d) ? d : NULL;
}
/* A graphics card when there is one, else the software driver. */
static EGLDisplay find_screen(void) {
    PFNEGLQUERYDEVICESEXTPROC devices = (void *)egl.GetProcAddress("eglQueryDevicesEXT");
    PFNEGLQUERYDEVICESTRINGEXTPROC describe = (void *)egl.GetProcAddress("eglQueryDeviceStringEXT");
    PFNEGLGETPLATFORMDISPLAYEXTPROC display = (void *)egl.GetProcAddress("eglGetPlatformDisplayEXT");
    if (!display) return NULL;
    EGLDeviceEXT list[16]; EGLint n = 0;
    if (devices && describe) devices(16, list, &n);
    for (int i = 0; i < n; i++) {
        if (has(describe(list[i], EGL_EXTENSIONS), "EGL_MESA_device_software")) continue;
        EGLDisplay d = display(EGL_PLATFORM_DEVICE_EXT, list[i], NULL);
        if (start(d)) return d;
    }
    EGLDisplay d = display(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    return start(d) ? d : NULL;
}
static int load(void *e, void *g) {
#define LOAD(n) if (!(egl.n = (void *)dlsym(e, "egl" #n))) return 0;
    EGL_FUNCTIONS(LOAD)
#undef LOAD
#define LOAD(n) if (!(gl.n = (void *)dlsym(g, "gl" #n)) && !(gl.n = (void *)egl.GetProcAddress("gl" #n))) return 0;
    GL_FUNCTIONS(LOAD)
#undef LOAD
    gl.ClipControl = (void *)egl.GetProcAddress("glClipControlEXT"); gl.GetGraphicsResetStatus = (void *)egl.GetProcAddress("glGetGraphicsResetStatusEXT");
    return 1;
}
/* A file of the driver Chrome draws WebGL with, which lies beside the program. BM_GL_FROM names another folder, or `system` for whatever this machine has. */
static int beside(char *to, size_t n, const char *name) {
    const char *from = getenv("BM_GL_FROM"); if (from && !strcmp(from, "system")) return 0;
    if (from) return snprintf(to, n, "%s/%s", from, name) < (int)n;
    int64_t k = program_folder(to, n - 1);
    return k > 0 && snprintf(to + k, n - k, "lib/gl/%s", name) < (int)(n - k);
}
static int open_driver(void) {
    static int tried;
    if (tried) return screen != NULL;
    tried = 1;
    const char *share = getenv("BLOOD_THREADS"); int few = share ? atoi(share) : 0; char at[4096], threads[16];
    /* A process that is to split must not start threads. */
    if (few == 1) setenv("BM_GL_ALONE", "1", 0);
    void *e = beside(at, sizeof at, LIB("libEGL")) ? dlopen(at, RTLD_NOW | RTLD_LOCAL) : NULL, *g = beside(at, sizeof at, LIB("libGLESv2")) ? dlopen(at, RTLD_NOW | RTLD_LOCAL) : NULL;
    if (e && g && load(e, g) && (screen = browser_screen())) return same = 1;
    /* Whoever holds a card has no use for another driver. */
    if (holds) return 0;
    /* Mesa's software driver: browsers start every shader variable at zero, and shaders rely on it. */
    setenv("glsl_zero_init", "true", 0);
    /* It draws with as many threads as the machine has cores. Beside seven other drawing processes that only gets in the way: two take 14 % less time than eight. */
    if (few > 0) { snprintf(threads, sizeof threads, "%d", few < 2 ? 2 : few); setenv("LP_NUM_THREADS", threads, 0); }
    /* Or it announces that on the terminal. */
    setenv("MESA_DEBUG", "silent", 0);
    e = dlopen("libEGL.so.1", RTLD_NOW | RTLD_LOCAL); g = dlopen("libGLESv2.so.2", RTLD_NOW | RTLD_LOCAL);
    if (e && g && load(e, g)) screen = find_screen();
    return screen != NULL;
}

#ifndef _WIN32
static int threads(void) { DIR *d = opendir("/proc/self/task"); int n = 0; if (d) { while (readdir(d)) n++; closedir(d); } return n - 2; }
#endif
/* Whether all this goes on working in the copies of a process that splits: nothing is open yet, or the software driver works without threads of its own,
   which are those that draw and those that write compiled shaders to disk. A copy does not have them, and would wait for them forever. */
static int32_t near_splits(void) {
#if defined(__APPLE__) || defined(_WIN32)
    /* The frameworks of macOS stop a copy that goes on without starting its program again, and Windows has no copies. */
    return 0;
#else
    if (same && screen) return threads() == 1;
    const char *draw = getenv("LP_NUM_THREADS"), *disk = getenv("MESA_SHADER_CACHE_DISABLE");
    return !screen || (soft && draw && !strcmp(draw, "0") && disk && !strcmp(disk, "true"));
#endif
}

static Ctx *find(uint32_t id) { for (int i = 0; i < n_all; i++) if (all[i]->id == id) return all[i]; return NULL; }
static void enter(Ctx *c) { if (egl.GetCurrentContext() != c->egl) { egl.BindAPI(EGL_OPENGL_ES_API); egl.MakeCurrent(screen, EGL_NO_SURFACE, EGL_NO_SURFACE, c->egl); } }

static void aim(Ctx *c) { gl.BindFramebuffer(GL_DRAW_FRAMEBUFFER, c->draw == c->fbo && c->even ? c->flat : c->draw); }
static void bind_back(Ctx *c) { aim(c); gl.BindFramebuffer(GL_READ_FRAMEBUFFER, c->read); }
static GLenum color_of(Ctx *c) { return c->flags & ALPHA ? GL_RGBA8 : GL_RGB8; }
/* Room for the samples. */
static void smooth(Ctx *c) {
    if (c->has_smooth) return;
    GLint had; gl.GetIntegerv(GL_RENDERBUFFER_BINDING, &had);
    GLenum depth = c->flags & STENCIL ? GL_DEPTH24_STENCIL8 : GL_DEPTH_COMPONENT24;
    int samples = c->flags & SMOOTH ? 4 : 0;
    gl.BindRenderbuffer(GL_RENDERBUFFER, c->color); gl.RenderbufferStorageMultisample(GL_RENDERBUFFER, samples, color_of(c), c->w, c->h);
    if (c->flags & (DEPTH | STENCIL)) { gl.BindRenderbuffer(GL_RENDERBUFFER, c->depth); gl.RenderbufferStorageMultisample(GL_RENDERBUFFER, samples, depth, c->w, c->h); }
    gl.BindRenderbuffer(GL_RENDERBUFFER, had);
    c->has_smooth = 1;
}
static void store(Ctx *c) {
    if (c->flags & SMOOTH) {
        GLint had; gl.GetIntegerv(GL_RENDERBUFFER_BINDING, &had);
        gl.BindRenderbuffer(GL_RENDERBUFFER, c->flat_color); gl.RenderbufferStorage(GL_RENDERBUFFER, color_of(c), c->w, c->h);
        gl.BindRenderbuffer(GL_RENDERBUFFER, had);
    } else smooth(c);
    c->has_store = c->stale = 1;
}
static void drop_store(Ctx *c) {
    GLint had; gl.GetIntegerv(GL_RENDERBUFFER_BINDING, &had);
    GLuint all_three[] = { c->color, c->depth, c->flat_color };
    for (int i = 0; i < 3; i++) { gl.BindRenderbuffer(GL_RENDERBUFFER, all_three[i]); gl.RenderbufferStorage(GL_RENDERBUFFER, i == 1 ? GL_DEPTH24_STENCIL8 : GL_RGBA8, 1, 1); }
    gl.BindRenderbuffer(GL_RENDERBUFFER, had);
    c->has_store = c->has_smooth = c->even = c->owed = c->deep = 0;
}
/* What the page has set up that must not touch our own work. */
typedef struct { GLboolean color[4], depth, cut, off; GLint front, back; } Rules;
static Rules lift(void) {
    Rules r; r.cut = gl.IsEnabled(GL_SCISSOR_TEST); r.off = gl.IsEnabled(GL_RASTERIZER_DISCARD);
    gl.GetBooleanv(GL_COLOR_WRITEMASK, r.color); gl.GetBooleanv(GL_DEPTH_WRITEMASK, &r.depth); gl.GetIntegerv(GL_STENCIL_WRITEMASK, &r.front); gl.GetIntegerv(GL_STENCIL_BACK_WRITEMASK, &r.back);
    if (r.cut) gl.Disable(GL_SCISSOR_TEST);
    if (r.off) gl.Disable(GL_RASTERIZER_DISCARD);
    gl.ColorMask(1, 1, 1, 1); gl.DepthMask(1); gl.StencilMaskSeparate(GL_FRONT_AND_BACK, ~0u);
    return r;
}
static void lower(Rules r) {
    gl.ColorMask(r.color[0], r.color[1], r.color[2], r.color[3]); gl.DepthMask(r.depth); gl.StencilMaskSeparate(GL_FRONT, r.front); gl.StencilMaskSeparate(GL_BACK, r.back);
    if (r.cut) gl.Enable(GL_SCISSOR_TEST);
    if (r.off) gl.Enable(GL_RASTERIZER_DISCARD);
}
/* Clears a buffer of the canvas as the page asked for it before. */
static void flood(Ctx *c, GLuint to, int color, int deep) {
    Rules r = lift();
    gl.BindFramebuffer(GL_DRAW_FRAMEBUFFER, to);
    if (color) gl.ClearBufferfv(GL_COLOR, 0, c->tint);
    if (deep == DEPTH) gl.ClearBufferfv(GL_DEPTH, 0, &c->far); else if (deep == STENCIL) gl.ClearBufferiv(GL_STENCIL, 0, &c->mark); else if (deep) gl.ClearBufferfi(GL_DEPTH_STENCIL, 0, c->far, c->mark);
    lower(r); aim(c);
}
static void wipe(Ctx *c) {
    memset(c->tint, 0, sizeof c->tint); c->far = 1; c->mark = 0; c->stale = 0;
    if (c->flags & SMOOTH) { c->even = c->owed = 1; c->deep = c->flags & (DEPTH | STENCIL); aim(c); }
    else flood(c, c->fbo, 1, c->flags & (DEPTH | STENCIL));
}
/* Does the clear that `flat` still waits for. */
static void pay(Ctx *c) { if (c->owed) { flood(c, c->flat, 1, 0); c->owed = 0; } }
static GLuint shader(GLenum type, const char *s) { GLuint x = gl.CreateShader(type); gl.ShaderSource(x, 1, &s, NULL); gl.CompileShader(x); return x; }
/* Gives every sample of `fbo` the colour its pixel has in `flat`. GLES has no copy in this direction. */
static void spread(Ctx *c) {
    static const GLenum switches[] = { GL_BLEND, GL_DEPTH_TEST, GL_STENCIL_TEST, GL_CULL_FACE, GL_SAMPLE_COVERAGE, GL_SAMPLE_ALPHA_TO_COVERAGE };
    GLint program, vao, unit, texture, sampler, view[4]; GLboolean on[6]; GLuint t;
    gl.GetIntegerv(GL_CURRENT_PROGRAM, &program); gl.GetIntegerv(GL_VERTEX_ARRAY_BINDING, &vao); gl.GetIntegerv(GL_ACTIVE_TEXTURE, &unit); gl.GetIntegerv(GL_VIEWPORT, view);
    if (!c->spreader) {
        c->spreader = gl.CreateProgram();
        gl.AttachShader(c->spreader, shader(GL_VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}"));
        gl.AttachShader(c->spreader, shader(GL_FRAGMENT_SHADER, "#version 300 es\nprecision highp float;precision highp sampler2D;uniform sampler2D t;out vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}"));
        gl.LinkProgram(c->spreader); gl.GenVertexArrays(1, &c->spreader_vao);
    }
    gl.ActiveTexture(GL_TEXTURE0); gl.GetIntegerv(GL_TEXTURE_BINDING_2D, &texture); gl.GetIntegerv(GL_SAMPLER_BINDING, &sampler);
    Rules r = lift();
    for (int i = 0; i < 6; i++) if ((on[i] = gl.IsEnabled(switches[i]))) gl.Disable(switches[i]);
    gl.GenTextures(1, &t); gl.BindTexture(GL_TEXTURE_2D, t); gl.BindSampler(0, 0);
    gl.BindFramebuffer(GL_READ_FRAMEBUFFER, c->flat); gl.CopyTexImage2D(GL_TEXTURE_2D, 0, color_of(c), 0, 0, c->w, c->h, 0);
    gl.TexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_NEAREST); gl.TexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_NEAREST);
    gl.BindFramebuffer(GL_DRAW_FRAMEBUFFER, c->fbo); gl.UseProgram(c->spreader); gl.BindVertexArray(c->spreader_vao); gl.Viewport(0, 0, c->w, c->h);
    gl.DrawArrays(GL_TRIANGLES, 0, 3);
    for (int i = 0; i < 6; i++) if (on[i]) gl.Enable(switches[i]);
    lower(r); gl.UseProgram(program); gl.BindVertexArray(vao); gl.Viewport(view[0], view[1], view[2], view[3]);
    gl.BindTexture(GL_TEXTURE_2D, texture); gl.BindSampler(0, sampler); gl.ActiveTexture(unit); gl.DeleteTextures(1, &t);
}
/* Moves the picture to where the samples are. */
static void promote(Ctx *c) {
    if (!c->even) return;
    smooth(c); c->even = 0;
    if (c->owed || c->deep) flood(c, c->fbo, c->owed, c->deep);
    if (!c->owed) { spread(c); c->mixed = 60; }
    c->owed = c->deep = 0; bind_back(c);
}
/* WebGL promises that depth nobody wrote yet is 1, and three.js draws its environment maps without a clear of its own. `rb` or `tex` was just given room. */
static void deepen(Ctx *c, GLenum format, int w, int h, int is_texture) {
    int both = format == GL_DEPTH24_STENCIL8 || format == GL_DEPTH32F_STENCIL8 || format == GL_DEPTH_STENCIL;
    if (w <= 0 || h <= 0 || !(both || format == GL_DEPTH_COMPONENT || format == GL_DEPTH_COMPONENT16 || format == GL_DEPTH_COMPONENT24 || format == GL_DEPTH_COMPONENT32F)) return;
    GLenum spot = both ? GL_DEPTH_STENCIL_ATTACHMENT : GL_DEPTH_ATTACHMENT; GLint what = 0; GLuint f = 0;
    gl.GetIntegerv(is_texture ? GL_TEXTURE_BINDING_2D : GL_RENDERBUFFER_BINDING, &what);
    if (!what) return;
    GLboolean depth, cut = gl.IsEnabled(GL_SCISSOR_TEST), off = gl.IsEnabled(GL_RASTERIZER_DISCARD); GLint front, back;
    gl.GetBooleanv(GL_DEPTH_WRITEMASK, &depth); gl.GetIntegerv(GL_STENCIL_WRITEMASK, &front); gl.GetIntegerv(GL_STENCIL_BACK_WRITEMASK, &back);
    if (cut) gl.Disable(GL_SCISSOR_TEST);
    if (off) gl.Disable(GL_RASTERIZER_DISCARD);
    gl.DepthMask(1); gl.StencilMaskSeparate(GL_FRONT_AND_BACK, ~0u);
    gl.GenFramebuffers(1, &f); gl.BindFramebuffer(GL_DRAW_FRAMEBUFFER, f);
    if (is_texture) gl.FramebufferTexture2D(GL_DRAW_FRAMEBUFFER, spot, GL_TEXTURE_2D, what, 0); else gl.FramebufferRenderbuffer(GL_DRAW_FRAMEBUFFER, spot, GL_RENDERBUFFER, what);
    if (gl.CheckFramebufferStatus(GL_DRAW_FRAMEBUFFER) == GL_FRAMEBUFFER_COMPLETE) { float far = 1; if (both) gl.ClearBufferfi(GL_DEPTH_STENCIL, 0, 1, 0); else gl.ClearBufferfv(GL_DEPTH, 0, &far); }
    aim(c); gl.DeleteFramebuffers(1, &f);
    gl.DepthMask(depth); gl.StencilMaskSeparate(GL_FRONT, front); gl.StencilMaskSeparate(GL_BACK, back);
    if (cut) gl.Enable(GL_SCISSOR_TEST);
    if (off) gl.Enable(GL_RASTERIZER_DISCARD);
}
static void own(Ctx *c) { if (!c->has_store) store(c); }
static void ready(Ctx *c) { own(c); if (c->stale) wipe(c); }
/* Around questions about the bound buffers. The page asked for one with samples, whatever we do. */
static void face(Ctx *c) { own(c); if (c->even && c->draw == c->fbo) { smooth(c); gl.BindFramebuffer(GL_DRAW_FRAMEBUFFER, c->fbo); } }
/* Before anything that may draw. */
static void drawing(Ctx *c) { if (c->draw != c->fbo) return; ready(c); promote(c); c->fresh = c->drawn = c->unresolved = 1; }
/* Whether a draw only has edges that run between pixels: two triangles that make up a rectangle on whole pixels, or one that is larger than the canvas. The corners come out of the
   vertex shader itself, which runs once more without drawing. */
static int covers(Ctx *c, GLenum mode, int first, int count, GLenum type, const void *at) {
    if (count < 3 || count > 6 || (mode == GL_TRIANGLES ? count % 3 : count > 4) || !(mode == GL_TRIANGLES || mode == GL_TRIANGLE_STRIP || mode == GL_TRIANGLE_FAN)) return 0;
    /* A driver of OpenGL ES 3.0 refuses indices while corners are written down, and the page would hear of it. */
    if (type && !c->loose) return 0;
    if (c->watched || c->using <= 0 || (uint32_t)c->using >= c->n_names || !c->names[c->using].tells) return 0;
    if (gl.IsEnabled(GL_DEPTH_TEST) || gl.IsEnabled(GL_STENCIL_TEST) || gl.IsEnabled(GL_SAMPLE_COVERAGE) || gl.IsEnabled(GL_SAMPLE_ALPHA_TO_COVERAGE)) return 0;
    GLint had, had_buffer; int n = mode == GL_TRIANGLES ? count : (count - 2) * 3; float v[6][4], x[6], y[6];
    gl.GetIntegerv(GL_TRANSFORM_FEEDBACK_BINDING, &had); gl.GetIntegerv(GL_TRANSFORM_FEEDBACK_BUFFER_BINDING, &had_buffer);
    if (!c->feedback) {
        gl.GenTransformFeedbacks(1, &c->feedback); gl.GenBuffers(1, &c->corners); gl.BindTransformFeedback(GL_TRANSFORM_FEEDBACK, c->feedback);
        gl.BindBuffer(GL_TRANSFORM_FEEDBACK_BUFFER, c->corners); gl.BufferData(GL_TRANSFORM_FEEDBACK_BUFFER, sizeof v, NULL, GL_DYNAMIC_READ); gl.BindBufferBase(GL_TRANSFORM_FEEDBACK_BUFFER, 0, c->corners);
    } else gl.BindTransformFeedback(GL_TRANSFORM_FEEDBACK, c->feedback);
    gl.BindBuffer(GL_TRANSFORM_FEEDBACK_BUFFER, c->corners);
    memset(v, 0, sizeof v); gl.BufferSubData(GL_TRANSFORM_FEEDBACK_BUFFER, 0, sizeof v, v);
    int off = gl.IsEnabled(GL_RASTERIZER_DISCARD);
    if (!off) gl.Enable(GL_RASTERIZER_DISCARD);
    gl.BeginTransformFeedback(GL_TRIANGLES);
    if (type) gl.DrawElements(mode, count, type, at); else gl.DrawArrays(mode, first, count);
    gl.EndTransformFeedback();
    if (!off) gl.Disable(GL_RASTERIZER_DISCARD);
    void *p = gl.MapBufferRange(GL_TRANSFORM_FEEDBACK_BUFFER, 0, n * 16, GL_MAP_READ_BIT);
    if (p) { memcpy(v, p, n * 16); gl.UnmapBuffer(GL_TRANSFORM_FEEDBACK_BUFFER); }
    gl.BindTransformFeedback(GL_TRANSFORM_FEEDBACK, had); gl.BindBuffer(GL_TRANSFORM_FEEDBACK_BUFFER, had_buffer);
    if (!p) return 0;
    GLint view[4]; gl.GetIntegerv(GL_VIEWPORT, view);
    for (int i = 0; i < n; i++) {
        float w = v[i][3]; if (!(w > 0) || !(v[i][2] >= -w && v[i][2] <= w)) return 0;
        x[i] = (v[i][0] / w + 1) / 2 * view[2] + view[0]; y[i] = (v[i][1] / w + 1) / 2 * view[3] + view[1];
        if (!(x[i] > -32768 && x[i] < 32768 && y[i] > -32768 && y[i] < 32768)) return 0;
    }
    if (n == 3) { /* All four corners of the viewport on the same side of every edge. */
        float turn = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (turn == 0) return 1;
        for (int e = 0; e < 3; e++) for (int k = 0; k < 4; k++) {
            float px = view[0] + (k & 1 ? view[2] : 0), py = view[1] + (k & 2 ? view[3] : 0); int f = (e + 1) % 3;
            if (((x[f] - x[e]) * (py - y[e]) - (px - x[e]) * (y[f] - y[e])) * turn < 0) return 0;
        }
        return 1;
    }
    float left = x[0], right = x[0], low = y[0], high = y[0]; int seen[2] = { 0, 0 };
    for (int i = 1; i < 6; i++) { if (x[i] < left) left = x[i]; if (x[i] > right) right = x[i]; if (y[i] < low) low = y[i]; if (y[i] > high) high = y[i]; }
    if (left != (int)left || right != (int)right || low != (int)low || high != (int)high) return 0;
    for (int i = 0; i < 6; i++) { if ((x[i] != left && x[i] != right) || (y[i] != low && y[i] != high)) return 0; seen[i / 3] |= 1 << ((x[i] == right) | (y[i] == high) << 1); }
    /* Each half has three corners, and the ones they lack lie across from each other. */
    int a = 15 & ~seen[0], b = 15 & ~seen[1];
    return (a == 1 && b == 8) || (a == 8 && b == 1) || (a == 2 && b == 4) || (a == 4 && b == 2);
}
/* Before a draw of the page. */
static void shapes(Ctx *c, GLenum mode, int first, int count, GLenum type, const void *at, int many) {
    if (c->draw != c->fbo) return;
    ready(c); c->fresh = c->drawn = 1;
    if (c->even) { if (!many && !c->mixed && !c->parted && covers(c, mode, first, count, type, at)) { pay(c); return; } promote(c); }
    c->unresolved = 1;
}
static void clear_planes(Ctx *c, GLbitfield what) {
    if (c->draw != c->fbo || !(c->flags & SMOOTH) || c->parted) { drawing(c); gl.Clear(what); return; }
    if (gl.IsEnabled(GL_RASTERIZER_DISCARD)) return;
    ready(c); c->fresh = c->drawn = 1;
    GLboolean m[4]; GLint box[4]; int part = gl.IsEnabled(GL_SCISSOR_TEST);
    if (part) { gl.GetIntegerv(GL_SCISSOR_BOX, box); part = box[0] > 0 || box[1] > 0 || box[0] + box[2] < c->w || box[1] + box[3] < c->h; }
    if (what & GL_COLOR_BUFFER_BIT) {
        gl.GetBooleanv(GL_COLOR_WRITEMASK, m);
        if (!part && m[0] && m[1] && m[2] && (m[3] || !(c->flags & ALPHA))) { gl.GetFloatv(GL_COLOR_CLEAR_VALUE, c->tint); c->even = c->owed = 1; }
        else { if (c->even) pay(c); else c->unresolved = 1; aim(c); gl.Clear(GL_COLOR_BUFFER_BIT); }
    }
    what &= (c->flags & DEPTH ? GL_DEPTH_BUFFER_BIT : 0) | (c->flags & STENCIL ? GL_STENCIL_BUFFER_BIT : 0);
    if (!what) { aim(c); return; }
    GLboolean depth; GLint front, back; gl.GetBooleanv(GL_DEPTH_WRITEMASK, &depth); gl.GetIntegerv(GL_STENCIL_WRITEMASK, &front); gl.GetIntegerv(GL_STENCIL_BACK_WRITEMASK, &back);
    if (c->even && !part && (depth || !(what & GL_DEPTH_BUFFER_BIT)) && (((front & back & 255) == 255) || !(what & GL_STENCIL_BUFFER_BIT))) {
        if (what & GL_DEPTH_BUFFER_BIT) { gl.GetFloatv(GL_DEPTH_CLEAR_VALUE, &c->far); c->deep |= DEPTH; }
        if (what & GL_STENCIL_BUFFER_BIT) { gl.GetIntegerv(GL_STENCIL_CLEAR_VALUE, &c->mark); c->deep |= STENCIL; }
        aim(c); return;
    }
    promote(c); aim(c); gl.Clear(what);
}
/* Before anything that reads the drawing buffer. */
static void settle(Ctx *c) {
    ready(c);
    if (c->flat == c->fbo) return;
    if (c->even) { pay(c); return; }
    if (!c->unresolved) return;
    GLboolean cut = gl.IsEnabled(GL_SCISSOR_TEST);
    if (cut) gl.Disable(GL_SCISSOR_TEST);
    gl.BindFramebuffer(GL_READ_FRAMEBUFFER, c->fbo); gl.BindFramebuffer(GL_DRAW_FRAMEBUFFER, c->flat);
    gl.BlitFramebuffer(0, 0, c->w, c->h, 0, 0, c->w, c->h, GL_COLOR_BUFFER_BIT, GL_NEAREST);
    bind_back(c);
    if (cut) gl.Enable(GL_SCISSOR_TEST);
    c->unresolved = 0;
}
static void reading(Ctx *c) { if (c->read == c->flat) settle(c); }

/* A drawing buffer of w x h for canvas `id`. The second call for a canvas gives it a new size. Answers 0 when this machine has no usable driver. */
static int32_t near_make(uint32_t id, int32_t w, int32_t h, int32_t flags) {
    Ctx *c = find(id);
    w = w < 1 ? 1 : w > LARGEST ? LARGEST : w; h = h < 1 ? 1 : h > LARGEST ? LARGEST : h;
    if (c) { enter(c); if (c->has_store) drop_store(c); c->w = w; c->h = h; c->fresh = c->drawn = 0; return 1; }
    if (n_all == 256 || !open_driver()) return 0;
    egl.BindAPI(EGL_OPENGL_ES_API);
    EGLint safe[] = { EGL_CONTEXT_MAJOR_VERSION, 3, EGL_CONTEXT_OPENGL_ROBUST_ACCESS_EXT, EGL_TRUE, EGL_NONE }, plain[] = { EGL_CONTEXT_MAJOR_VERSION, 3, EGL_NONE };
    /* Like Chrome's: variables and textures nobody filled start at zero, an index past the end of an array is held back in the shader itself, and a draw without a buffer is a mistake. */
    EGLint firm[] = { EGL_CONTEXT_MAJOR_VERSION, 3, EGL_CONTEXT_OPENGL_ROBUST_ACCESS_EXT, EGL_TRUE, 0x34F8 /* hardened */, EGL_TRUE, 0x3453 /* robust resource initialization */, EGL_TRUE, 0x3452 /* client arrays */, EGL_FALSE, EGL_NONE };
    EGLContext e = same ? egl.CreateContext(screen, EGL_NO_CONFIG_KHR, EGL_NO_CONTEXT, firm) : NULL; int loose = !e;
    if (!e) e = egl.CreateContext(screen, EGL_NO_CONFIG_KHR, EGL_NO_CONTEXT, safe);
    if (!e) e = egl.CreateContext(screen, EGL_NO_CONFIG_KHR, EGL_NO_CONTEXT, plain);
    if (!e) return 0;
    c = all[n_all++] = calloc(1, sizeof *c);
    c->id = id; c->egl = e; c->w = w; c->h = h; c->flags = flags; c->align = 4; c->loose = loose;
    enter(c);
    can_flip = has((const char *)gl.GetString(GL_EXTENSIONS), "GL_ANGLE_pack_reverse_row_order");
    const char *who = (const char *)gl.GetString(GL_RENDERER); soft = who && strstr(who, "llvmpipe") != NULL;
    GLuint f[2], r[3]; gl.GenFramebuffers(2, f); gl.GenRenderbuffers(3, r);
    c->fbo = f[0]; c->flat = flags & SMOOTH ? f[1] : f[0]; c->color = r[0]; c->depth = r[1]; c->flat_color = r[2];
    if (flags & SMOOTH) { gl.BindFramebuffer(GL_FRAMEBUFFER, c->flat); gl.BindRenderbuffer(GL_RENDERBUFFER, c->flat_color); gl.FramebufferRenderbuffer(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_RENDERBUFFER, c->flat_color); }
    gl.BindFramebuffer(GL_FRAMEBUFFER, c->fbo);
    gl.BindRenderbuffer(GL_RENDERBUFFER, c->color); gl.FramebufferRenderbuffer(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_RENDERBUFFER, c->color);
    if (flags & (DEPTH | STENCIL)) { gl.BindRenderbuffer(GL_RENDERBUFFER, c->depth); gl.FramebufferRenderbuffer(GL_FRAMEBUFFER, flags & STENCIL ? GL_DEPTH_STENCIL_ATTACHMENT : GL_DEPTH_ATTACHMENT, GL_RENDERBUFFER, c->depth); }
    gl.BindRenderbuffer(GL_RENDERBUFFER, 0);
    c->draw = c->fbo; c->read = c->flat; bind_back(c);
    gl.Viewport(0, 0, w, h); gl.Scissor(0, 0, w, h);
    return 1;
}
static void near_drop(uint32_t id) {
    for (int i = 0; i < n_all; i++) if (all[i]->id == id) {
        Ctx *c = all[i];
        if (egl.GetCurrentContext() == c->egl) egl.MakeCurrent(screen, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
        egl.DestroyContext(screen, c->egl);
        free(c->names); free(c); all[i] = all[--n_all];
        return;
    }
}

/* Names */
static GLuint name_of(Ctx *c, int32_t id) { return id > 0 && (uint32_t)id < c->n_names ? c->names[id].name : 0; }
static int32_t id_of(Ctx *c, GLuint name, int kind) { if (name) for (uint32_t i = 1; i < c->n_names; i++) if (c->names[i].name == name && c->names[i].kind == kind) return i; return 0; }
static void create(Ctx *c, uint32_t id, int kind, GLenum type) {
    if (id > 1u << 24) return;
    if (id >= c->n_names) { uint32_t n = id * 2 + 64; void *p = realloc(c->names, n * sizeof *c->names); if (!p) return; c->names = p; memset(c->names + c->n_names, 0, (n - c->n_names) * sizeof *c->names); c->n_names = n; }
    GLuint v = 0;
    switch (kind) {
    case BUFFER: gl.GenBuffers(1, &v); break;
    case TEXTURE: gl.GenTextures(1, &v); break;
    case FRAMEBUFFER: gl.GenFramebuffers(1, &v); break;
    case RENDERBUFFER: gl.GenRenderbuffers(1, &v); break;
    case VERTEX_ARRAY: gl.GenVertexArrays(1, &v); break;
    case PROGRAM: v = gl.CreateProgram(); break;
    case SHADER: v = gl.CreateShader(type); break;
    case SAMPLER: gl.GenSamplers(1, &v); break;
    case QUERY: gl.GenQueries(1, &v); break;
    case FEEDBACK: gl.GenTransformFeedbacks(1, &v); break;
    }
    c->names[id].name = v; c->names[id].kind = kind; c->names[id].tells = 0;
}
static void discard(Ctx *c, int32_t id) {
    GLuint v = name_of(c, id);
    if (!v) return;
    switch (c->names[id].kind) {
    case BUFFER: gl.DeleteBuffers(1, &v); break;
    case TEXTURE: gl.DeleteTextures(1, &v); break;
    case FRAMEBUFFER: gl.DeleteFramebuffers(1, &v); if (c->draw == v) c->draw = c->fbo; if (c->read == v) c->read = c->flat; bind_back(c); break;
    case RENDERBUFFER: gl.DeleteRenderbuffers(1, &v); break;
    case VERTEX_ARRAY: gl.DeleteVertexArrays(1, &v); break;
    case PROGRAM: gl.DeleteProgram(v); break;
    case SHADER: gl.DeleteShader(v); break;
    case SAMPLER: gl.DeleteSamplers(1, &v); break;
    case QUERY: gl.DeleteQueries(1, &v); break;
    case FEEDBACK: gl.DeleteTransformFeedbacks(1, &v); break;
    }
    c->names[id].name = 0;
}
static void bind_frame(Ctx *c, GLenum target, int32_t id) {
    GLuint v = name_of(c, id);
    if (target != GL_READ_FRAMEBUFFER) c->draw = v ? v : c->fbo;
    if (target != GL_DRAW_FRAMEBUFFER) c->read = v ? v : c->flat;
    bind_back(c);
}
/* The page calls the parts of the drawing buffer by other names than a framebuffer object has. */
static GLenum part(GLenum e) { return e == GL_BACK || e == GL_COLOR ? GL_COLOR_ATTACHMENT0 : e == GL_DEPTH ? GL_DEPTH_ATTACHMENT : e == GL_STENCIL ? GL_STENCIL_ATTACHMENT : e; }
enum { PARTS = 17 };
/* Not more than PARTS of them, which is more than any driver takes. */
static const GLenum *parts(Ctx *c, GLenum target, int n, const int32_t *list) {
    static __thread GLenum out[PARTS];
    int own = target == GL_READ_FRAMEBUFFER ? c->read == c->flat : c->draw == c->fbo;
    for (int i = 0; i < n && i < PARTS; i++) out[i] = own ? part(list[i]) : (GLenum)list[i];
    return out;
}

/* Pixels. What is not known here counts as the largest there is, as the driver may know it. */
static int channels(GLenum f) {
    switch (f) {
    case GL_RED: case GL_RED_INTEGER: case GL_ALPHA: case GL_LUMINANCE: case GL_DEPTH_COMPONENT: case GL_DEPTH_STENCIL: return 1;
    case GL_RG: case GL_RG_INTEGER: case GL_LUMINANCE_ALPHA: return 2;
    case GL_RGB: case GL_RGB_INTEGER: return 3;
    }
    return 4;
}
static int pixel_bytes(GLenum f, GLenum t) {
    switch (t) {
    case GL_UNSIGNED_BYTE: case GL_BYTE: return channels(f);
    case GL_UNSIGNED_SHORT: case GL_SHORT: case GL_HALF_FLOAT: return channels(f) * 2;
    case GL_UNSIGNED_INT: case GL_INT: case GL_FLOAT: return channels(f) * 4;
    case GL_UNSIGNED_SHORT_5_6_5: case GL_UNSIGNED_SHORT_4_4_4_4: case GL_UNSIGNED_SHORT_5_5_5_1: return 2;
    case GL_UNSIGNED_INT_24_8: case GL_UNSIGNED_INT_2_10_10_10_REV: case GL_UNSIGNED_INT_10F_11F_11F_REV: case GL_UNSIGNED_INT_5_9_9_9_REV: return 4;
    case GL_FLOAT_32_UNSIGNED_INT_24_8_REV: return 8;
    }
    return channels(f) * 4;
}
static uint16_t half(float v) {
    union { float f; uint32_t u; } x = { v };
    uint32_t s = x.u >> 16 & 0x8000, e = x.u >> 23 & 255, m = x.u & 0x7fffff;
    if (e < 113) return s | (e < 102 ? 0 : ((m | 0x800000) >> (126 - e)) + (((m | 0x800000) >> (125 - e)) & 1));
    if (e > 142) return s | 0x7c00;
    return s | (((e - 112) << 10 | m >> 13) + (m >> 12 & 1));
}
static uint8_t mul(uint8_t v, uint8_t a) { return (v * a + 127) / 255; }
static uint8_t unmul(uint8_t v, uint8_t a) { int r = a ? (v * 255 + a / 2) / a : 0; return r > 255 ? 255 : r; }

static uint8_t *room(size_t n) { static __thread uint8_t *p; static __thread size_t cap; if (n > cap) { free(p); p = malloc(n); cap = p ? n : 0; } return p; }
/* `w` x `h` pixels of a picture, RGBA bytes, for each of `deep` layers, as the page asked for them. The layers lie `apart` rows from each other. Chrome turns the whole picture over before it takes
   a part of it. Gives NULL when there is no memory. */
static const uint8_t *convert(Ctx *c, const uint8_t *src, int sw, int sh, int w, int h, int deep, int apart, GLenum format, GLenum type, int premultiplied) {
#define ROW(i) (src + ((size_t)(c->flip ? sh - 1 - (c->skip_y + (int)(i / h) * apart + (int)(i % h)) : c->skip_y + (int)(i / h) * apart + (int)(i % h)) * sw + c->skip_x) * 4)
    int same = premultiplied == !!c->premultiply, plain = format == GL_RGBA && type == GL_UNSIGNED_BYTE, n = channels(format); size_t rows = (size_t)h * deep, line = (size_t)w * pixel_bytes(format, type);
    if (!same) { same = 1; for (size_t i = 0; i < rows && same; i++) { const uint8_t *s = ROW(i); for (int x = 0; x < w; x++) if (s[x * 4 + 3] != 255) { same = 0; break; } } }
    if (same && plain && sw == w && !c->flip && (deep == 1 || apart == h)) return ROW((size_t)0);
    uint8_t *out = room(rows * line), *other = malloc((size_t)w * 4);
    if (!out || !other) { free(other); return NULL; }
    /* Of other types nothing is written below. */
    if (type != GL_UNSIGNED_BYTE && type != GL_FLOAT && type != GL_HALF_FLOAT && type != GL_UNSIGNED_SHORT_5_6_5 && type != GL_UNSIGNED_SHORT_4_4_4_4 && type != GL_UNSIGNED_SHORT_5_5_5_1) memset(out, 0, rows * line);
    for (size_t i = 0; i < rows; i++) {
        const uint8_t *s = ROW(i);
        uint8_t *d = out + i * line;
        if (!same) {
            for (int x = 0; x < w * 4; x += 4) {
                uint8_t a = s[x + 3];
                for (int k = 0; k < 3; k++) other[x + k] = premultiplied ? unmul(s[x + k], a) : mul(s[x + k], a);
                other[x + 3] = a;
            }
            s = other;
        }
        if (plain) { memcpy(d, s, line); continue; }
        for (int x = 0; x < w; x++, s += 4) {
            uint8_t v[4] = { s[0], s[1], s[2], s[3] };
            if (format == GL_ALPHA) v[0] = s[3];
            if (format == GL_LUMINANCE_ALPHA) v[1] = s[3];
            for (int k = 0; k < n; k++) switch (type) {
                case GL_UNSIGNED_BYTE: d[x * n + k] = v[k]; break;
                case GL_FLOAT: ((float *)d)[x * n + k] = v[k] / 255.0f; break;
                case GL_HALF_FLOAT: ((uint16_t *)d)[x * n + k] = half(v[k] / 255.0f); break;
            }
            if (type == GL_UNSIGNED_SHORT_5_6_5) ((uint16_t *)d)[x] = v[0] >> 3 << 11 | v[1] >> 2 << 5 | v[2] >> 3;
            if (type == GL_UNSIGNED_SHORT_4_4_4_4) ((uint16_t *)d)[x] = v[0] >> 4 << 12 | v[1] >> 4 << 8 | v[2] >> 4 << 4 | v[3] >> 4;
            if (type == GL_UNSIGNED_SHORT_5_5_5_1) ((uint16_t *)d)[x] = v[0] >> 3 << 11 | v[1] >> 3 << 6 | v[2] >> 3 << 1 | v[3] >> 7;
        }
    }
    free(other);
    return out;
#undef ROW
}
/* Turns and multiplies the rows of a typed array, which GLES does not offer. */
static const uint8_t *arrange(Ctx *c, const uint8_t *src, size_t stride, int w, int h, GLenum format, GLenum type) {
    int bytes = pixel_bytes(format, type), n = channels(format);
    uint8_t *out = room((size_t)w * h * bytes);
    for (int y = 0; out && y < h; y++) {
        uint8_t *d = out + (size_t)y * w * bytes;
        memcpy(d, src + (size_t)(c->flip ? h - 1 - y : y) * stride, (size_t)w * bytes);
        if (!c->premultiply || (format != GL_RGBA && format != GL_LUMINANCE_ALPHA)) continue;
        if (type == GL_UNSIGNED_BYTE) for (int x = 0; x < w; x++) for (int k = 0; k < n - 1; k++) d[x * n + k] = mul(d[x * n + k], d[x * n + n - 1]);
        if (type == GL_FLOAT) for (int x = 0; x < w; x++) for (int k = 0; k < n - 1; k++) ((float *)d)[x * n + k] *= ((float *)d)[x * n + n - 1];
    }
    return out;
}
static void unpack(Ctx *c, int tight) {
    gl.PixelStorei(GL_UNPACK_ALIGNMENT, tight ? 1 : c->align); gl.PixelStorei(GL_UNPACK_ROW_LENGTH, tight ? 0 : c->row); gl.PixelStorei(GL_UNPACK_SKIP_PIXELS, tight ? 0 : c->skip_x);
    gl.PixelStorei(GL_UNPACK_SKIP_ROWS, tight ? 0 : c->skip_y); gl.PixelStorei(GL_UNPACK_IMAGE_HEIGHT, tight ? 0 : c->rows); gl.PixelStorei(GL_UNPACK_SKIP_IMAGES, tight ? 0 : c->skip_z);
}
/* WebGL 1 names formats without a size and leaves the size to the type. */
static void old_format(GLint *internal, GLenum *format, GLenum *type) {
    if (*type == GL_HALF_FLOAT_OES) *type = GL_HALF_FLOAT;
    if (*format == GL_SRGB_EXT) { *format = GL_RGB; *internal = GL_SRGB8; }
    if (*format == GL_SRGB_ALPHA_EXT) { *format = GL_RGBA; *internal = GL_SRGB8_ALPHA8; }
    if (*type == GL_FLOAT && *internal == GL_RGBA) *internal = GL_RGBA32F;
    if (*type == GL_FLOAT && *internal == GL_RGB) *internal = GL_RGB32F;
    if (*type == GL_HALF_FLOAT && *internal == GL_RGBA) *internal = GL_RGBA16F;
    if (*type == GL_HALF_FLOAT && *internal == GL_RGB) *internal = GL_RGB16F;
    if (*internal == GL_DEPTH_STENCIL) *internal = GL_DEPTH24_STENCIL8;
    if (*internal == GL_DEPTH_COMPONENT) *internal = *type == GL_UNSIGNED_SHORT ? GL_DEPTH_COMPONENT16 : GL_DEPTH_COMPONENT24;
}
typedef struct { int32_t sub, dims; GLenum target; int32_t level, internal, x, y, z, w, h, d; GLenum format, type; int32_t from, size, sw, sh; uint8_t data[]; } Upload;
/* `left` bytes come after `u`. What Chrome looks at before it asks its driver is looked at here, with the same answers. */
static void upload(Ctx *c, const Upload *u, size_t left, const uint8_t *picture, int pw, int ph) {
    GLint internal = u->internal, bound = 0; GLenum format = u->format, type = u->type;
    if (!(c->flags & TWO)) old_format(&internal, &format, &type);
    gl.GetIntegerv(GL_PIXEL_UNPACK_BUFFER_BINDING, &bound);
    /* Layers from nowhere come from the start of the buffer when one is bound. */
    int layers = u->dims == 3, from = u->from == NOTHING && layers && bound ? BOUND_BUFFER : u->from, drawn = from == PICTURE || from == IMAGE_DATA, sw = from == PICTURE ? pw : u->sw, sh = from == PICTURE ? ph : u->sh;
    int w = u->w, h = u->h, d = layers ? u->d : 1, turned = c->flip || c->premultiply, tight = 1;
    const uint8_t *src = from == PICTURE ? picture : u->data; const void *px = NULL;
    if (u->sub && from == NOTHING) { wrong(c, layers || bound ? GL_INVALID_OPERATION : GL_INVALID_VALUE); return; }
    if (drawn && w == -1 && h == -1) { w = sw; h = sh; }
    if (w < 0 || h < 0 || d < 0 || w > LARGEST || h > LARGEST || d > LARGEST || (from == BOUND_BUFFER && u->size < 0) || (drawn && (!src || sw < 1 || sh < 1))) { wrong(c, GL_INVALID_VALUE); return; }
    /* `across` pixels make a row of the source and `down` rows a layer. An upload may not take more than that of either. */
    Wide bytes = pixel_bytes(format, type), across = c->row ? c->row : w, down = layers && c->rows ? c->rows : h, stride = row_of(across * bytes, c->align), start = c->skip_y * stride + c->skip_x * bytes;
    int fits = !!bound == (from == BOUND_BUFFER);
    if (from == ARRAY || from == BOUND_BUFFER) fits = fits && c->skip_x + (Wide)w <= across && !(turned && (layers || bound)) && (!layers || c->skip_y + (Wide)h <= down);
    if (from == ARRAY) fits = fits && u->size >= 0 && (size_t)u->size <= left && (!w || !h || !d || start + (d - 1 + (layers ? (Wide)c->skip_z : 0)) * down * stride + (h - 1) * stride + w * bytes <= u->size);
    if (drawn) fits = fits && d > 0 && c->skip_x + (Wide)w <= sw && c->skip_y + (d - 1) * down + h <= sh && (from == PICTURE || (Wide)sw * sh * 4 <= (Wide)left);
    if (!fits) { wrong(c, GL_INVALID_OPERATION); return; }
    if (from == BOUND_BUFFER) { px = (void *)(intptr_t)u->size; tight = 0; }
    else if (from == ARRAY) { tight = !layers && turned && w && h; px = tight ? arrange(c, src + (size_t)start, (size_t)stride, w, h, format, type) : src; }
    else if (drawn && w && h) px = convert(c, src, sw, sh, w, h, d, (int)down, format, type, from == PICTURE);
    /* No memory, which is also what Chrome says to a part of a picture without width or height. */
    if (!px && (drawn || (from == ARRAY && w && h))) { wrong(c, GL_OUT_OF_MEMORY); return; }
    unpack(c, tight);
    if (layers) { if (u->sub) gl.TexSubImage3D(u->target, u->level, u->x, u->y, u->z, w, h, d, format, type, px); else gl.TexImage3D(u->target, u->level, internal, w, h, d, 0, format, type, px); }
    else if (u->sub) gl.TexSubImage2D(u->target, u->level, u->x, u->y, w, h, format, type, px);
    else { gl.TexImage2D(u->target, u->level, internal, w, h, 0, format, type, px); if (from == NOTHING && !u->level && u->target == GL_TEXTURE_2D) deepen(c, internal, w, h, 1); }
}
static void compressed(Ctx *c, const Upload *u, size_t left) {
    if (u->size < 0 || (size_t)u->size > left) { wrong(c, GL_INVALID_VALUE); return; }
    if (u->dims == 3 && u->sub) gl.CompressedTexSubImage3D(u->target, u->level, u->x, u->y, u->z, u->w, u->h, u->d, u->format, u->size, u->data);
    else if (u->dims == 3) gl.CompressedTexImage3D(u->target, u->level, u->internal, u->w, u->h, u->d, 0, u->size, u->data);
    else if (u->sub) gl.CompressedTexSubImage2D(u->target, u->level, u->x, u->y, u->w, u->h, u->format, u->size, u->data);
    else gl.CompressedTexImage2D(u->target, u->level, u->internal, u->w, u->h, 0, u->size, u->data);
}
/* Into a buffer (a[6]) from byte a[7] on, or into an array of the page that has a[7] bytes. */
static void read_pixels(Ctx *c, const int32_t *a) {
    GLenum type = a[5] == GL_HALF_FLOAT_OES ? GL_HALF_FLOAT : a[5]; GLint align, row, x, y, bound = 0; int w = a[2], h = a[3];
    reading(c);
    if (w < 0 || h < 0 || a[7] < 0) { wrong(c, GL_INVALID_VALUE); return; }
    gl.GetIntegerv(GL_PIXEL_PACK_BUFFER_BINDING, &bound); if (!bound != !a[6]) { wrong(c, GL_INVALID_OPERATION); return; }
    if (bound) { gl.ReadPixels(a[0], a[1], w, h, a[4], type, (void *)(intptr_t)a[7]); return; }
    gl.GetIntegerv(GL_PACK_ALIGNMENT, &align); gl.GetIntegerv(GL_PACK_ROW_LENGTH, &row); gl.GetIntegerv(GL_PACK_SKIP_PIXELS, &x); gl.GetIntegerv(GL_PACK_SKIP_ROWS, &y);
    if (!w || !h) return;
    Wide bytes = pixel_bytes(a[4], type), across = row ? row : w, stride = row_of(across * bytes, align), need = (y + (Wide)h - 1) * stride + (x + (Wide)w) * bytes;
    if (x + (Wide)w > across || need > a[7]) { wrong(c, GL_INVALID_OPERATION); return; }
    gl.ReadPixels(a[0], a[1], w, h, a[4], type, answer((size_t)need));
}

/* Programs */
/* The text at the end of a call. One that goes on past the call counts as empty. */
static const char *text_in(const int32_t *a, int words) { return words > 0 && memchr(a, 0, (size_t)words * 4) ? (const char *)a : ""; }
static void text(const char *s) { size_t n = s ? strlen(s) : 0; memcpy(answer(n), s ? s : "", n); }
/* A text that grows. */
typedef struct { char *s; size_t n, cap; } Text;
static void add(Text *t, const char *form, ...) {
    va_list a; va_start(a, form); int k = vsnprintf(NULL, 0, form, a); va_end(a);
    if (t->n + k >= t->cap) { t->cap = (t->n + k + 1) * 2; if (!(t->s = realloc(t->s, t->cap))) { fprintf(stderr, "No memory left for WebGL.\n"); _exit(1); } }
    va_start(a, form); vsnprintf(t->s + t->n, k + 1, form, a); va_end(a); t->n += k;
}
/* Everything a page may ask about a linked program, in one answer. */
static void describe_program(GLuint p, int ours) {
    GLint linked = 0, n = 0, blocks = 0; char s[1024]; GLint size; GLenum type;
    Text page = { 0 };
    gl.GetProgramiv(p, GL_LINK_STATUS, &linked);
    add(&page, "{\"linked\":%d,\"attribs\":[", linked);
    if (linked) gl.GetProgramiv(p, GL_ACTIVE_ATTRIBUTES, &n);
    for (int i = 0; i < n; i++) { gl.GetActiveAttrib(p, i, sizeof s, NULL, &size, &type, s); add(&page, "%s[\"%s\",%d,%u,%d]", i ? "," : "", s, size, type, gl.GetAttribLocation(p, s)); }
    add(&page, "],\"uniforms\":["); n = 0;
    if (linked) gl.GetProgramiv(p, GL_ACTIVE_UNIFORMS, &n);
    for (int i = 0; i < n; i++) {
        gl.GetActiveUniform(p, i, sizeof s, NULL, &size, &type, s);
        static const GLenum asked[] = { GL_UNIFORM_BLOCK_INDEX, GL_UNIFORM_OFFSET, GL_UNIFORM_ARRAY_STRIDE, GL_UNIFORM_MATRIX_STRIDE, GL_UNIFORM_IS_ROW_MAJOR };
        GLint v[5]; GLuint k = i;
        for (int j = 0; j < 5; j++) gl.GetActiveUniformsiv(p, 1, &k, asked[j], v + j);
        add(&page, "%s[\"%s\",%d,%u,%d,%d,%d,%d,%d", i ? "," : "", s, size, type, v[0], v[1], v[2], v[3], v[4]);
        size_t z = strlen(s);
        if (v[0] < 0 && z > 3 && !strcmp(s + z - 3, "[0]")) for (int j = 0; j < size; j++) { snprintf(s + z - 3, sizeof s - z, "[%d]", j); add(&page, ",%d", gl.GetUniformLocation(p, s)); }
        else add(&page, ",%d", v[0] < 0 ? gl.GetUniformLocation(p, s) : -1);
        add(&page, "]");
    }
    add(&page, "],\"blocks\":[");
    if (linked) gl.GetProgramiv(p, GL_ACTIVE_UNIFORM_BLOCKS, &blocks);
    for (int i = 0; i < blocks; i++) {
        GLint bytes, vs, fs, count; GLint list[1024];
        gl.GetActiveUniformBlockName(p, i, sizeof s, NULL, s);
        gl.GetActiveUniformBlockiv(p, i, GL_UNIFORM_BLOCK_DATA_SIZE, &bytes); gl.GetActiveUniformBlockiv(p, i, GL_UNIFORM_BLOCK_REFERENCED_BY_VERTEX_SHADER, &vs); gl.GetActiveUniformBlockiv(p, i, GL_UNIFORM_BLOCK_REFERENCED_BY_FRAGMENT_SHADER, &fs);
        gl.GetActiveUniformBlockiv(p, i, GL_UNIFORM_BLOCK_ACTIVE_UNIFORMS, &count);
        if (count > 1024) count = 0;
        if (count) gl.GetActiveUniformBlockiv(p, i, GL_UNIFORM_BLOCK_ACTIVE_UNIFORM_INDICES, list);
        add(&page, "%s[\"%s\",%d,%d,%d,[", i ? "," : "", s, bytes, vs, fs);
        for (int j = 0; j < count; j++) add(&page, "%s%d", j ? "," : "", list[j]);
        add(&page, "]]");
    }
    add(&page, "],\"varyings\":["); n = 0;
    if (linked && !ours) gl.GetProgramiv(p, GL_TRANSFORM_FEEDBACK_VARYINGS, &n);
    for (int i = 0; i < n; i++) { gl.GetTransformFeedbackVarying(p, i, sizeof s, NULL, &size, &type, s); add(&page, "%s[\"%s\",%d,%u]", i ? "," : "", s, size, type); }
    add(&page, "]}");
    text(page.s); free(page.s);
}
static void varyings(GLuint p, GLenum mode, int n, const char *s, size_t left) {
    const char *list[64];
    for (int i = 0; i < n && i < 64; i++) { const char *stop = left ? memchr(s, 0, left) : NULL; list[i] = stop ? s : ""; size_t k = stop ? stop - s + 1 : left; s += k; left -= k; }
    gl.TransformFeedbackVaryings(p, n < 64 ? n : 64, list, mode);
}
/* Links a program so that the corners it makes can be read, unless the page wants something of the kind itself. */
static void link_program(Ctx *c, int32_t id) {
    GLuint p = name_of(c, id); GLint good = 0; if (!p) { gl.LinkProgram(p); return; }
    static const char *const corner[] = { "gl_Position" };
    if (c->names[id].tells != 2) { gl.TransformFeedbackVaryings(p, 1, corner, GL_INTERLEAVED_ATTRIBS); c->names[id].tells = 1; }
    gl.LinkProgram(p);
    if (c->names[id].tells == 1) { gl.GetProgramiv(p, GL_LINK_STATUS, &good); if (!good) { gl.TransformFeedbackVaryings(p, 0, corner, GL_INTERLEAVED_ATTRIBS); c->names[id].tells = 0; gl.LinkProgram(p); } }
}
/* `n` numbers for a uniform of `size` parts; kind 0 is float, 1 int, 2 unsigned. */
static void uniform(Ctx *c, int at, int kind, int size, int n, const void *v) {
    if (size < 1 || n < size || n % size) { wrong(c, GL_INVALID_VALUE); return; }
#define SIZE(k) case k: if (kind == 0) gl.Uniform##k##fv(at, n / k, v); else if (kind == 1) gl.Uniform##k##iv(at, n / k, v); else gl.Uniform##k##uiv(at, n / k, v); break;
    switch (size) { SIZE(1) SIZE(2) SIZE(3) SIZE(4) }
#undef SIZE
}
static void matrix(Ctx *c, int at, int columns, int rows, int turned, int n, const float *v) {
    if (columns < 2 || columns > 4 || rows < 2 || rows > 4 || n < columns * rows || n % (columns * rows)) { wrong(c, GL_INVALID_VALUE); return; }
    n /= columns * rows;
#define SHAPE(c, r, name) case c * 4 + r: gl.name(at, n, turned, v); break;
    switch (columns * 4 + rows) {
    SHAPE(2, 2, UniformMatrix2fv) SHAPE(2, 3, UniformMatrix2x3fv) SHAPE(2, 4, UniformMatrix2x4fv) SHAPE(3, 2, UniformMatrix3x2fv) SHAPE(3, 3, UniformMatrix3fv)
    SHAPE(3, 4, UniformMatrix3x4fv) SHAPE(4, 2, UniformMatrix4x2fv) SHAPE(4, 3, UniformMatrix4x3fv) SHAPE(4, 4, UniformMatrix4fv)
    }
#undef SHAPE
}
/* Only names that WebGL knows get through, and WebGL 1 knows the first five. */
static void pixel_store(Ctx *c, GLenum what, int v) {
    static const GLenum names[] = { GL_UNPACK_ALIGNMENT, GL_PACK_ALIGNMENT, 0x9240, 0x9241, 0x9243, GL_UNPACK_ROW_LENGTH, GL_UNPACK_SKIP_PIXELS, GL_UNPACK_SKIP_ROWS, GL_UNPACK_IMAGE_HEIGHT, GL_UNPACK_SKIP_IMAGES,
        GL_PACK_ROW_LENGTH, GL_PACK_SKIP_PIXELS, GL_PACK_SKIP_ROWS };
    int two = !!(c->flags & TWO), at = 0, n = two ? 13 : 5; while (at < n && names[at] != what) at++;
    if (at == n && !(two && v < 0)) { wrong(c, GL_INVALID_ENUM); return; }
    if ((two && v < 0) || (at < 2 && v != 1 && v != 2 && v != 4 && v != 8) || (what == 0x9243 && v && v != 0x9244)) { wrong(c, GL_INVALID_VALUE); return; }
    switch (what) {
    case 0x9240: c->flip = !!v; break;
    case 0x9241: c->premultiply = !!v; break;
    case 0x9243: break;
    case GL_UNPACK_ALIGNMENT: c->align = v; break;
    case GL_UNPACK_ROW_LENGTH: c->row = v; break;
    case GL_UNPACK_SKIP_PIXELS: c->skip_x = v; break;
    case GL_UNPACK_SKIP_ROWS: c->skip_y = v; break;
    case GL_UNPACK_IMAGE_HEIGHT: c->rows = v; break;
    case GL_UNPACK_SKIP_IMAGES: c->skip_z = v; break;
    default: gl.PixelStorei(what, v);
    }
}
static int unpack_value(Ctx *c, GLenum what) {
    switch (what) {
    case 0x9240: return c->flip;
    case 0x9241: return c->premultiply;
    case GL_UNPACK_ALIGNMENT: return c->align;
    case GL_UNPACK_ROW_LENGTH: return c->row;
    case GL_UNPACK_SKIP_PIXELS: return c->skip_x;
    case GL_UNPACK_SKIP_ROWS: return c->skip_y;
    case GL_UNPACK_IMAGE_HEIGHT: return c->rows;
    case GL_UNPACK_SKIP_IMAGES: return c->skip_z;
    }
    return 0;
}
static void buffer_part(GLenum target, int at, int n) { void *p = gl.MapBufferRange(target, at, n, GL_MAP_READ_BIT); if (p) { memcpy(answer(n), p, n); gl.UnmapBuffer(target); } }
/* The next mistake of the page. The holder of a card may have come across it first. No memory left on the card is none of the page's: then the holder ends, and the film is made without it. */
static GLenum mistake(Ctx *c) {
    GLenum e = gl.GetError();
    if (holds && (e == GL_OUT_OF_MEMORY || e == GL_CONTEXT_LOST || (gl.GetGraphicsResetStatus && gl.GetGraphicsResetStatus()))) { fprintf(stderr, "The graphics card %s.\n", e == GL_OUT_OF_MEMORY ? "has no memory left" : "gave up"); _exit(1); }
    if (c->mistake) { e = c->mistake; c->mistake = 0; }
    return e;
}
/* What the software driver says when a page asks how much it can do. A card can do more of most things, and a page that makes use of that would come out another way: with eight samples,
   with larger pictures, with thick lines. */
static const int32_t LIMITS[][2] = { { GL_MAX_TEXTURE_SIZE, 8192 }, { GL_MAX_VIEWPORT_DIMS, 8192 }, { GL_MAX_RENDERBUFFER_SIZE, 8192 }, { GL_MAX_CUBE_MAP_TEXTURE_SIZE, 16384 }, { GL_MAX_3D_TEXTURE_SIZE, 2048 },
    { GL_MAX_ARRAY_TEXTURE_LAYERS, 2048 }, { GL_MAX_SAMPLES, 4 }, { GL_SUBPIXEL_BITS, 4 }, { GL_MAX_VERTEX_ATTRIBS, 16 }, { GL_MAX_VERTEX_UNIFORM_VECTORS, 4096 }, { GL_MAX_FRAGMENT_UNIFORM_VECTORS, 4096 },
    { GL_MAX_VERTEX_UNIFORM_COMPONENTS, 16384 }, { GL_MAX_FRAGMENT_UNIFORM_COMPONENTS, 16384 }, { GL_MAX_VARYING_VECTORS, 31 }, { GL_MAX_VARYING_COMPONENTS, 124 }, { GL_MAX_VERTEX_OUTPUT_COMPONENTS, 128 },
    { GL_MAX_FRAGMENT_INPUT_COMPONENTS, 128 }, { GL_MAX_TEXTURE_IMAGE_UNITS, 32 }, { GL_MAX_VERTEX_TEXTURE_IMAGE_UNITS, 32 }, { GL_MAX_COMBINED_TEXTURE_IMAGE_UNITS, 64 }, { GL_MAX_DRAW_BUFFERS, 8 },
    { GL_MAX_COLOR_ATTACHMENTS, 8 }, { GL_MAX_VERTEX_UNIFORM_BLOCKS, 14 }, { GL_MAX_FRAGMENT_UNIFORM_BLOCKS, 14 }, { GL_MAX_COMBINED_UNIFORM_BLOCKS, 60 }, { GL_MAX_UNIFORM_BUFFER_BINDINGS, 72 },
    { GL_MAX_UNIFORM_BLOCK_SIZE, 65536 }, { GL_MAX_COMBINED_VERTEX_UNIFORM_COMPONENTS, 245760 }, { GL_MAX_COMBINED_FRAGMENT_UNIFORM_COMPONENTS, 245760 }, { GL_MAX_TRANSFORM_FEEDBACK_INTERLEAVED_COMPONENTS, 128 } };
static void hold_back(int32_t what, int n, int32_t *v) {
    if (!on_card) return;
    for (size_t i = 0; i < sizeof LIMITS / sizeof *LIMITS; i++) if (LIMITS[i][0] == what) for (int k = 0; k < n; k++) if (v[k] > LIMITS[i][1]) v[k] = LIMITS[i][1];
    if (what == GL_UNIFORM_BUFFER_OFFSET_ALIGNMENT && v[0] < 256) v[0] = 256;
}
static void hold_back_floats(int32_t what, float *v) { if (on_card && what == GL_ALIASED_LINE_WIDTH_RANGE) v[1] = 1; if (on_card && what == GL_ALIASED_POINT_SIZE_RANGE && v[1] > 1023) v[1] = 1023; }
/* The software driver knows four samples or none. */
static int samples_for(int n) { return on_card && n > 1 && n < 4 ? 4 : n; }
static void sample_counts(GLenum target, GLenum format) {
    GLint n = 0; gl.GetInternalformativ(target, format, GL_NUM_SAMPLE_COUNTS, 1, &n); int32_t *v = answer(n * 4); gl.GetInternalformativ(target, format, GL_SAMPLES, n, v);
    if (on_card) for (int i = 0; i < n; i++) if (v[i] == 4) { *(int32_t *)answer(4) = 4; return; }
}
/* Whether corners may come from byte `at` of the buffer that is bound. Drivers that are not `loose` see for themselves whether there is one. */
static int placed(Ctx *c, int32_t at) {
    GLint b = 1; if (at < 0) return wrong(c, GL_INVALID_VALUE);
    if (at && c->loose) gl.GetIntegerv(GL_ARRAY_BUFFER_BINDING, &b);
    return b || wrong(c, GL_INVALID_OPERATION);
}
/* Whether everything a draw reads is in a buffer: the corners, and `count` indices from byte `at` on when they have a `type`. */
static int fed(Ctx *c, int count, GLenum type, int32_t at) {
    GLint n = 0, b = 0, one = type == GL_UNSIGNED_INT ? 4 : type == GL_UNSIGNED_SHORT ? 2 : 1; float on[4], of[4]; if (at < 0) return wrong(c, GL_INVALID_VALUE);
    if (!c->loose) return 1;
    if (type) {
        gl.GetIntegerv(GL_ELEMENT_ARRAY_BUFFER_BINDING, &b); if (b) gl.GetBufferParameteriv(GL_ELEMENT_ARRAY_BUFFER, GL_BUFFER_SIZE, &n);
        if (!b || at % one || (count > 0 && at + (Wide)count * one > n)) return wrong(c, GL_INVALID_OPERATION);
    }
    gl.GetIntegerv(GL_MAX_VERTEX_ATTRIBS, &n);
    for (int i = 0; i < n; i++) { gl.GetVertexAttribfv(i, GL_VERTEX_ATTRIB_ARRAY_ENABLED, on); gl.GetVertexAttribfv(i, GL_VERTEX_ATTRIB_ARRAY_BUFFER_BINDING, of); if (on[0] && !of[0]) return wrong(c, GL_INVALID_OPERATION); }
    return 1;
}
/* Whether the `words` at the end of a call hold so many bytes. Fewer than none is for the driver to refuse. */
static int holds_all(int32_t bytes, int words) { return bytes <= (int64_t)words * 4; }
/* Whether a clear has all the numbers that a driver reads. */
static int enough(Ctx *c, GLenum buffer, int n) { return n >= (buffer == GL_COLOR ? 4 : 1) || wrong(c, GL_INVALID_VALUE); }
/* Which of the page's objects is bound at `what`, as its number. */
static int bound(Ctx *c, GLenum what, int kind) {
    GLint v = 0;
    gl.GetIntegerv(what, &v);
    return id_of(c, v, kind);
}
static int attached(Ctx *c, GLenum target, GLenum at, GLenum what) {
    GLint type = 0, v = 0; at = *parts(c, target, 1, (int32_t *)&at);
    gl.GetFramebufferAttachmentParameteriv(target, at, GL_FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE, &type);
    int own = target == GL_READ_FRAMEBUFFER ? c->read == c->flat : c->draw == c->fbo;
    if (what == GL_FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) return own && type ? GL_FRAMEBUFFER_DEFAULT : type;
    gl.GetFramebufferAttachmentParameteriv(target, at, what, &v);
    return what == GL_FRAMEBUFFER_ATTACHMENT_OBJECT_NAME ? id_of(c, v, type == GL_TEXTURE ? TEXTURE : RENDERBUFFER) : v;
}

/* Every call a page can put in the buffer. The letters tell webgl.js what the call takes: i a number, f a float, o one of the page's objects.
   A dash means webgl.js writes this one itself, and the letters behind it are what it has at least. A call with less than that is passed over. TWO_ calls exist in WebGL 2 only.
   Nothing may be read past the `given` words of a call. */
#define N(k) name_of(c, a[k])
#define OFFSET(k) (void *)(intptr_t)a[k]
#define TEXT(k) text_in(a + k, given - k)
#define ANSWER(type) *(type *)answer(sizeof(type))
#define CALLS(ONE_, TWO_) \
    ONE_(activeTexture, "i", gl.ActiveTexture(a[0])) \
    ONE_(attachShader, "oo", gl.AttachShader(N(0), N(1))) \
    ONE_(bindAttribLocation, "-oi", gl.BindAttribLocation(N(0), a[1], TEXT(2))) \
    ONE_(bindBuffer, "io", gl.BindBuffer(a[0], N(1))) \
    ONE_(bindFramebuffer, "io", bind_frame(c, a[0], a[1])) \
    ONE_(bindRenderbuffer, "io", gl.BindRenderbuffer(a[0], N(1))) \
    ONE_(bindTexture, "io", gl.BindTexture(a[0], N(1))) \
    ONE_(blendColor, "ffff", gl.BlendColor(f[0], f[1], f[2], f[3])) \
    ONE_(blendEquation, "i", gl.BlendEquationSeparate(a[0], a[0])) \
    ONE_(blendEquationSeparate, "ii", gl.BlendEquationSeparate(a[0], a[1])) \
    ONE_(blendFunc, "ii", gl.BlendFuncSeparate(a[0], a[1], a[0], a[1])) \
    ONE_(blendFuncSeparate, "iiii", gl.BlendFuncSeparate(a[0], a[1], a[2], a[3])) \
    ONE_(bufferData, "-iiii", if (!a[3] || holds_all(a[1], given - 4)) gl.BufferData(a[0], a[1], a[3] ? a + 4 : NULL, a[2])) \
    ONE_(bufferSubData, "-iii", if (holds_all(a[2], given - 3)) gl.BufferSubData(a[0], a[1], a[2], a + 3)) \
    ONE_(clear, "i", clear_planes(c, a[0])) \
    ONE_(clearColor, "ffff", gl.ClearColor(f[0], f[1], f[2], f[3])) \
    ONE_(clearDepth, "f", gl.ClearDepthf(f[0])) \
    ONE_(clearStencil, "i", gl.ClearStencil(a[0])) \
    ONE_(colorMask, "iiii", gl.ColorMask(a[0], a[1], a[2], a[3])) \
    ONE_(compileShader, "-o", const char *s = TEXT(1); gl.ShaderSource(N(0), 1, &s, NULL); gl.CompileShader(N(0))) \
    ONE_(compressed, "-iiiiiiiiiiiiiiiii", compressed(c, (Upload *)a, (size_t)(given - 17) * 4)) \
    ONE_(copyTexImage2D, "iiiiiiii", reading(c); gl.CopyTexImage2D(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7])) \
    ONE_(copyTexSubImage2D, "iiiiiiii", reading(c); gl.CopyTexSubImage2D(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7])) \
    ONE_(create, "-oii", create(c, a[0], a[1], a[2])) \
    ONE_(cullFace, "i", gl.CullFace(a[0])) \
    ONE_(discard, "-o", discard(c, a[0])) \
    ONE_(depthFunc, "i", gl.DepthFunc(a[0])) \
    ONE_(depthMask, "i", gl.DepthMask(a[0])) \
    ONE_(depthRange, "ff", gl.DepthRangef(f[0], f[1])) \
    ONE_(detachShader, "oo", gl.DetachShader(N(0), N(1))) \
    ONE_(disable, "i", gl.Disable(a[0])) \
    ONE_(disableVertexAttribArray, "i", gl.DisableVertexAttribArray(a[0])) \
    ONE_(drawArrays, "iii", if (fed(c, 0, 0, 0)) { shapes(c, a[0], a[1], a[2], 0, NULL, 0); gl.DrawArrays(a[0], a[1], a[2]); }) \
    ONE_(drawElements, "iiii", if (fed(c, a[1], a[2], a[3])) { shapes(c, a[0], 0, a[1], a[2], OFFSET(3), 0); gl.DrawElements(a[0], a[1], a[2], OFFSET(3)); }) \
    ONE_(enable, "i", gl.Enable(a[0])) \
    ONE_(enableVertexAttribArray, "i", gl.EnableVertexAttribArray(a[0])) \
    ONE_(framebufferRenderbuffer, "iiio", gl.FramebufferRenderbuffer(a[0], a[1], a[2], N(3))) \
    ONE_(framebufferTexture2D, "iiioi", gl.FramebufferTexture2D(a[0], a[1], a[2], N(3), a[4])) \
    ONE_(frontFace, "i", gl.FrontFace(a[0])) \
    ONE_(generateMipmap, "i", gl.GenerateMipmap(a[0])) \
    ONE_(hint, "ii", gl.Hint(a[0], a[1])) \
    ONE_(lineWidth, "f", gl.LineWidth(on_card && f[0] > 1 ? 1 : f[0])) \
    ONE_(linkProgram, "o", link_program(c, a[0])) \
    ONE_(pixelStorei, "ii", pixel_store(c, a[0], a[1])) \
    ONE_(polygonOffset, "ff", gl.PolygonOffset(f[0], f[1])) \
    ONE_(renderbufferStorage, "iiii", gl.RenderbufferStorage(a[0], a[1] == GL_DEPTH_STENCIL ? GL_DEPTH24_STENCIL8 : a[1], a[2], a[3]); deepen(c, a[1], a[2], a[3], 0)) \
    ONE_(sampleCoverage, "fi", gl.SampleCoverage(f[0], a[1])) \
    ONE_(scissor, "iiii", gl.Scissor(a[0], a[1], a[2], a[3])) \
    ONE_(stencilFunc, "iii", gl.StencilFuncSeparate(GL_FRONT_AND_BACK, a[0], a[1], a[2])) \
    ONE_(stencilFuncSeparate, "iiii", gl.StencilFuncSeparate(a[0], a[1], a[2], a[3])) \
    ONE_(stencilMask, "i", gl.StencilMaskSeparate(GL_FRONT_AND_BACK, a[0])) \
    ONE_(stencilMaskSeparate, "ii", gl.StencilMaskSeparate(a[0], a[1])) \
    ONE_(stencilOp, "iii", gl.StencilOpSeparate(GL_FRONT_AND_BACK, a[0], a[1], a[2])) \
    ONE_(stencilOpSeparate, "iiii", gl.StencilOpSeparate(a[0], a[1], a[2], a[3])) \
    ONE_(texParameterf, "iif", gl.TexParameterf(a[0], a[1], f[2])) \
    ONE_(texParameteri, "iii", gl.TexParameteri(a[0], a[1], a[2])) \
    ONE_(upload, "-iiiiiiiiiiiiiiiii", upload(c, (Upload *)a, (size_t)(given - 17) * 4, picture, pw, ph)) \
    ONE_(uniform, "-iiii", if (a[3] <= given - 4) uniform(c, a[0], a[1], a[2], a[3], a + 4)) \
    ONE_(uniformMatrix, "-iiiii", if (a[4] <= given - 5) matrix(c, a[0], a[1], a[2], a[3], a[4], f + 5)) \
    ONE_(useProgram, "o", gl.UseProgram(N(0)); c->using = a[0]) \
    ONE_(validateProgram, "o", gl.ValidateProgram(N(0))) \
    ONE_(vertexAttrib4f, "iffff", gl.VertexAttrib4fv(a[0], f + 1)) \
    ONE_(vertexAttribPointer, "iiiiii", if (placed(c, a[5])) gl.VertexAttribPointer(a[0], a[1], a[2], a[3], a[4], OFFSET(5))) \
    ONE_(viewport, "iiii", gl.Viewport(a[0], a[1], a[2], a[3])) \
    ONE_(vertexAttribDivisor, "ii", gl.VertexAttribDivisor(a[0], a[1])) \
    ONE_(drawArraysInstanced, "iiii", if (fed(c, 0, 0, 0)) { shapes(c, a[0], a[1], a[2], 0, NULL, a[3] != 1); gl.DrawArraysInstanced(a[0], a[1], a[2], a[3]); }) \
    ONE_(drawElementsInstanced, "iiiii", if (fed(c, a[1], a[2], a[3])) { shapes(c, a[0], 0, a[1], a[2], OFFSET(3), a[4] != 1); gl.DrawElementsInstanced(a[0], a[1], a[2], OFFSET(3), a[4]); }) \
    ONE_(bindVertexArray, "o", gl.BindVertexArray(N(0))) \
    ONE_(drawBuffers, "-i", if (a[0] >= given) break; if (c->draw == c->fbo && (c->parted || a[0] != 1 || a[1] != GL_BACK)) { drawing(c); c->parted = 1; } gl.DrawBuffers(a[0] < PARTS ? a[0] : PARTS, parts(c, GL_DRAW_FRAMEBUFFER, a[0], a + 1))) \
    ONE_(clipControl, "ii", if (gl.ClipControl) gl.ClipControl(a[0], a[1])) \
    TWO_(beginQuery, "io", promote(c); c->watched++; gl.BeginQuery(a[0], N(1))) \
    TWO_(endQuery, "i", c->watched -= c->watched > 0; gl.EndQuery(a[0])) \
    TWO_(beginTransformFeedback, "i", promote(c); c->watched++; gl.BeginTransformFeedback(a[0])) \
    TWO_(endTransformFeedback, "", c->watched -= c->watched > 0; gl.EndTransformFeedback()) \
    TWO_(pauseTransformFeedback, "", gl.PauseTransformFeedback()) \
    TWO_(resumeTransformFeedback, "", gl.ResumeTransformFeedback()) \
    TWO_(bindTransformFeedback, "io", gl.BindTransformFeedback(a[0], N(1))) \
    TWO_(transformFeedbackVaryings, "-oii", if (N(0)) c->names[a[0]].tells = 2; varyings(N(0), a[1], a[2], (char *)(a + 3), (size_t)(given - 3) * 4)) \
    TWO_(bindBufferBase, "iio", gl.BindBufferBase(a[0], a[1], N(2))) \
    TWO_(bindBufferRange, "iioii", gl.BindBufferRange(a[0], a[1], N(2), a[3], a[4])) \
    TWO_(bindSampler, "io", gl.BindSampler(a[0], N(1))) \
    TWO_(samplerParameterf, "oif", gl.SamplerParameterf(N(0), a[1], f[2])) \
    TWO_(samplerParameteri, "oii", gl.SamplerParameteri(N(0), a[1], a[2])) \
    TWO_(blitFramebuffer, "iiiiiiiiii", reading(c); drawing(c); gl.BlitFramebuffer(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9])) \
    TWO_(clearBufferfi, "iifi", drawing(c); gl.ClearBufferfi(a[0], a[1], f[2], a[3])) \
    TWO_(clearBufferfv, "-ii", if (enough(c, a[0], given - 2)) { drawing(c); gl.ClearBufferfv(a[0], a[1], f + 2); }) \
    TWO_(clearBufferiv, "-ii", if (enough(c, a[0], given - 2)) { drawing(c); gl.ClearBufferiv(a[0], a[1], a + 2); }) \
    TWO_(clearBufferuiv, "-ii", if (enough(c, a[0], given - 2)) { drawing(c); gl.ClearBufferuiv(a[0], a[1], (GLuint *)a + 2); }) \
    TWO_(copyBufferSubData, "iiiii", gl.CopyBufferSubData(a[0], a[1], a[2], a[3], a[4])) \
    TWO_(copyTexSubImage3D, "iiiiiiiii", reading(c); gl.CopyTexSubImage3D(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8])) \
    TWO_(framebufferTextureLayer, "iioii", gl.FramebufferTextureLayer(a[0], a[1], N(2), a[3], a[4])) \
    TWO_(invalidateFramebuffer, "-ii", if (a[1] <= given - 2) gl.InvalidateFramebuffer(a[0], a[1] < PARTS ? a[1] : PARTS, parts(c, a[0], a[1], a + 2))) \
    TWO_(readBuffer, "i", gl.ReadBuffer(*parts(c, GL_READ_FRAMEBUFFER, 1, a))) \
    TWO_(renderbufferStorageMultisample, "iiiii", gl.RenderbufferStorageMultisample(a[0], samples_for(a[1]), a[2] == GL_DEPTH_STENCIL ? GL_DEPTH24_STENCIL8 : a[2], a[3], a[4]); deepen(c, a[2], a[3], a[4], 0)) \
    TWO_(texStorage2D, "iiiii", gl.TexStorage2D(a[0], a[1], a[2], a[3], a[4]); if (a[0] == GL_TEXTURE_2D) deepen(c, a[2], a[3], a[4], 1)) \
    TWO_(texStorage3D, "iiiiii", gl.TexStorage3D(a[0], a[1], a[2], a[3], a[4], a[5])) \
    TWO_(uniformBlockBinding, "oii", gl.UniformBlockBinding(N(0), a[1], a[2])) \
    TWO_(vertexAttribI4i, "iiiii", gl.VertexAttribI4iv(a[0], a + 1)) \
    TWO_(vertexAttribI4ui, "iiiii", gl.VertexAttribI4uiv(a[0], (GLuint *)a + 1)) \
    TWO_(vertexAttribIPointer, "iiiii", if (placed(c, a[4])) gl.VertexAttribIPointer(a[0], a[1], a[2], a[3], OFFSET(4))) \
    TWO_(enableiOES, "ii", gl.Enablei(a[0], a[1])) \
    TWO_(disableiOES, "ii", gl.Disablei(a[0], a[1])) \
    TWO_(colorMaskiOES, "iiiii", gl.ColorMaski(a[0], a[1], a[2], a[3], a[4])) \
    TWO_(blendEquationSeparateiOES, "iii", gl.BlendEquationSeparatei(a[0], a[1], a[2])) \
    TWO_(blendFuncSeparateiOES, "iiiii", gl.BlendFuncSeparatei(a[0], a[1], a[2], a[3], a[4])) \
    ONE_(attached, "-iii", face(c); ANSWER(int32_t) = attached(c, a[0], a[1], a[2]); aim(c)) \
    ONE_(bound, "-ii", ANSWER(int32_t) = bound(c, a[0], a[1])) \
    ONE_(bufferParameter, "-ii", gl.GetBufferParameteriv(a[0], a[1], answer(4))) \
    ONE_(bufferPart, "-iii", buffer_part(a[0], a[1], a[2])) \
    ONE_(extensions, "-", text((char *)gl.GetString(GL_EXTENSIONS))) \
    ONE_(finish, "-", gl.Finish(); answer(0)) \
    ONE_(floats, "-ii", if (a[1] < 0 || a[1] > 64) break; gl.GetFloatv(a[0], answer(a[1] * 4)); hold_back_floats(a[0], (float *)reply)) \
    ONE_(ints, "-ii", if (a[1] < 0 || a[1] > 64) break; if (a[0] == GL_SAMPLES || a[0] == GL_SAMPLE_BUFFERS || a[0] == GL_DEPTH_BITS || a[0] == GL_STENCIL_BITS) face(c); else own(c); gl.GetIntegerv(a[0], answer(a[1] * 4)); hold_back(a[0], a[1], (int32_t *)reply); aim(c)) \
    ONE_(fragData, "-o", ANSWER(int32_t) = gl.GetFragDataLocation(N(0), TEXT(1))) \
    ONE_(frameStatus, "-i", face(c); ANSWER(int32_t) = gl.CheckFramebufferStatus(a[0]); aim(c)) \
    ONE_(indexed, "-iii", gl.GetIntegeri_v(a[0], a[1], answer(4)); if (a[2]) *(int32_t *)reply = id_of(c, *(GLint *)reply, a[2])) \
    ONE_(isEnabled, "-i", ANSWER(int32_t) = gl.IsEnabled(a[0])) \
    ONE_(lastError, "-", ANSWER(int32_t) = mistake(c)) \
    ONE_(program, "-o", describe_program(N(0), N(0) && c->names[a[0]].tells == 1)) \
    ONE_(programInt, "-oi", gl.GetProgramiv(N(0), a[1], answer(4))) \
    ONE_(programLog, "-o", gl.GetProgramInfoLog(N(0), 65535, NULL, answer(65536))) \
    ONE_(queryValue, "-o", gl.GetQueryObjectuiv(N(0), GL_QUERY_RESULT, answer(4))) \
    ONE_(readPixels, "-iiiiiiii", read_pixels(c, a)) \
    ONE_(renderbufferInt, "-ii", gl.GetRenderbufferParameteriv(a[0], a[1], answer(4))) \
    ONE_(sampleCounts, "-ii", sample_counts(a[0], a[1])) \
    ONE_(samplerValue, "-oi", gl.GetSamplerParameterfv(N(0), a[1], answer(4))) \
    ONE_(shaderInt, "-oi", gl.GetShaderiv(N(0), a[1], answer(4))) \
    ONE_(shaderLog, "-o", gl.GetShaderInfoLog(N(0), 65535, NULL, answer(65536))) \
    ONE_(textureValue, "-ii", gl.GetTexParameterfv(a[0], a[1], answer(4))) \
    ONE_(uniformValue, "-oii", if (a[2]) gl.GetUniformfv(N(0), a[1], answer(64)); else gl.GetUniformiv(N(0), a[1], answer(64))) \
    ONE_(unpackValue, "-i", ANSWER(int32_t) = unpack_value(c, a[0])) \
    ONE_(vertexValue, "-iii", gl.GetVertexAttribfv(a[0], a[1], answer(16)); if (a[2]) *(int32_t *)reply = id_of(c, *(float *)reply, BUFFER)) \
    ONE_(vertexOffset, "-i", void *p = NULL; gl.GetVertexAttribPointerv(a[0], GL_VERTEX_ATTRIB_ARRAY_POINTER, &p); ANSWER(int32_t) = (intptr_t)p)

#define NUMBER(name, takes, ...) OP_##name,
enum { CALLS(NUMBER, NUMBER) CALL_COUNT };
#undef NUMBER

/* The calls with what they take, in the order of their numbers, for webgl.js. */
const char *kgl_calls(void) {
#define ONE(name, takes, ...) #name ":" takes " "
#define TWO(name, takes, ...) "2" #name ":" takes " "
    return CALLS(ONE, TWO);
#undef ONE
#undef TWO
}
uint64_t kgl_calls_len(void) { return strlen(kgl_calls()); }
void kgl_calls_copy(char *out, size_t n) { memcpy(out, kgl_calls(), n); }

/* With BM_GL=<file> every call is finished before the next one starts, and the file tells how much processor time each kind of call and each program took. `tools/gl` reads it. */
static const char *watch; static double spent;
static struct Seen { int op, program, count, w, h, samples; uint32_t times; double ms; } seen[1024]; static int n_seen;
static void note(int op, const int32_t *a, int n) {
    if (op < 0 || op > CALL_COUNT + 1) return;
    gl.Finish();
    struct Seen s = { .op = op, .ms = worked() - spent };
    int draws = n > 2 && (op == OP_drawArrays || op == OP_drawElements || op == OP_drawArraysInstanced || op == OP_drawElementsInstanced), shader = n > 0 && op == OP_compileShader;
    if (draws) { GLint v[4]; gl.GetIntegerv(GL_VIEWPORT, v); s.w = v[2]; s.h = v[3]; gl.GetIntegerv(GL_CURRENT_PROGRAM, &s.program); gl.GetIntegerv(GL_SAMPLES, &s.samples); s.count = a[op == OP_drawElements || op == OP_drawElementsInstanced ? 1 : 2]; }
    if (op == OP_upload && n > 9) { s.w = a[8]; s.h = a[9]; }
    if (shader || (n > 0 && op == OP_linkProgram)) s.program = a[0];
    if (shader) { char to[4096]; snprintf(to, sizeof to, "%s.%d.glsl", watch, a[0]); FILE *f = fopen(to, "w"); if (f) { fputs(text_in(a + 1, n - 1), f); fclose(f); } }
    int k = 0; while (k < n_seen && !(seen[k].op == s.op && seen[k].program == s.program && seen[k].count == s.count && seen[k].w == s.w && seen[k].h == s.h && seen[k].samples == s.samples)) k++;
    if (k == n_seen) { if (n_seen == 1024) return; seen[n_seen++] = s; seen[k].ms = 0; }
    seen[k].times++; seen[k].ms += s.ms;
    spent = worked();
}
static void tell(void) {
    static const char *const names[] = {
#define NAME(name, takes, ...) #name,
        CALLS(NAME, NAME) "resolve", "read"
#undef NAME
    };
    FILE *f = fopen(watch, "w"); if (!f) return;
    for (int i = 0; i < n_seen; i++) fprintf(f, "%s\t%d\t%d\t%dx%d\t%d\t%u\t%.2f\n", names[seen[i].op], seen[i].program, seen[i].count, seen[i].w, seen[i].h, seen[i].samples, seen[i].times, seen[i].ms);
    fclose(f);
}

/* Replays a buffer of calls: number, length in words, arguments. `picture` is the image an upload in this buffer shows. Answers the length of what the last question gave. */
static uint64_t near_run(uint32_t id, const uint8_t *calls, size_t n, const uint8_t *picture, size_t picture_n, int32_t pw, int32_t ph) {
    Ctx *c = find(id);
    reply_len = 0;
    if (!c) return 0;
    if (picture_n < (size_t)pw * ph * 4) picture = NULL;
    enter(c);
    const int32_t *p = (const int32_t *)calls, *end = p + n / 4;
    if (!watch) watch = getenv("BM_GL") ? getenv("BM_GL") : "";
    if (*watch) spent = worked();
    while (end - p >= 2 && p[1] >= 0 && p[1] <= end - p - 2) {
        const int32_t *a = p + 2, given = p[1]; const float *f = (const float *)a;
        switch (p[0]) {
#define CASE(name, takes, ...) case OP_##name: { if (given < (int)sizeof takes - 1 - (takes[0] == '-')) break; __VA_ARGS__; break; }
        CALLS(CASE, CASE)
#undef CASE
        }
        if (*watch) note(p[0], a, p[1]);
        p = a + p[1];
    }
    return reply_len;
}
void kgl_reply_copy(uint8_t *out, size_t n) { if (n <= reply_len) memcpy(out, reply, n); }

/* Whether the page has drawn something the host has not read. */
static int32_t near_fresh(uint32_t id) { Ctx *c = find(id); return c && c->fresh; }
/* The drawing buffer as premultiplied RGBA, top row first. Answers 0 when `out` was left as it was. */
static int32_t near_read(uint32_t id, uint8_t *out, size_t n) {
    Ctx *c = find(id);
    if (!c || n < (size_t)c->w * c->h * 4) return 0;
    enter(c); c->mixed -= c->mixed > 0;
    if (watch && *watch) spent = worked();
    settle(c);
    if (watch && *watch) note(CALL_COUNT, NULL, 0);
    static const GLenum names[] = { GL_PACK_ALIGNMENT, GL_PACK_ROW_LENGTH, GL_PACK_SKIP_PIXELS, GL_PACK_SKIP_ROWS };
    GLint had[4], buffer;
    for (int i = 0; i < 4; i++) { gl.GetIntegerv(names[i], had + i); gl.PixelStorei(names[i], i ? 0 : 4); }
    gl.GetIntegerv(GL_PIXEL_PACK_BUFFER_BINDING, &buffer); gl.BindBuffer(GL_PIXEL_PACK_BUFFER, 0);
    gl.BindFramebuffer(GL_READ_FRAMEBUFFER, c->flat);
    if (can_flip) gl.PixelStorei(GL_PACK_REVERSE_ROW_ORDER_ANGLE, 1);
    gl.ReadPixels(0, 0, c->w, c->h, GL_RGBA, GL_UNSIGNED_BYTE, out);
    if (can_flip) gl.PixelStorei(GL_PACK_REVERSE_ROW_ORDER_ANGLE, 0);
    else {
        size_t line = (size_t)c->w * 4; uint8_t *t = malloc(line);
        for (int y = 0; y < c->h / 2; y++) { uint8_t *p = out + y * line, *q = out + (c->h - 1 - y) * line; memcpy(t, p, line); memcpy(p, q, line); memcpy(q, t, line); }
        free(t);
    }
    bind_back(c);
    gl.BindBuffer(GL_PIXEL_PACK_BUFFER, buffer);
    for (int i = 0; i < 4; i++) gl.PixelStorei(names[i], had[i]);
    if ((c->flags & ALPHA) && !(c->flags & PREMULTIPLIED)) for (size_t i = 0; i < (size_t)c->w * c->h * 4; i += 4) for (int k = 0; k < 3; k++) out[i + k] = mul(out[i + k], out[i + 3]);
    c->fresh = 0;
    if (watch && *watch) { note(CALL_COUNT + 1, NULL, 0); tell(); }
    return 1;
}
/* The frame is over. A buffer the page did not ask to keep starts empty after that, and one that rested for a frame gives its memory back. */
static void near_end(uint32_t id) {
    Ctx *c = find(id);
    if (!c || c->flags & KEEP) return;
    if (c->drawn) c->stale = 1;
    else if (c->has_store) { enter(c); drop_store(c); }
    c->drawn = 0;
}
/* What a read leaves behind, without the pixels: for a copy that goes through the calls of another page again. */
static void near_look(uint32_t id) { Ctx *c = find(id); if (!c) return; enter(c); c->mixed -= c->mixed > 0; settle(c); bind_back(c); c->fresh = 0; }

/* Where the calls of this process go: to the driver in it, or to the process that holds a card. */
static struct { int32_t (*make)(uint32_t, int32_t, int32_t, int32_t); void (*drop)(uint32_t); uint64_t (*run)(uint32_t, const uint8_t *, size_t, const uint8_t *, size_t, int32_t, int32_t);
    int32_t (*fresh)(uint32_t), (*read)(uint32_t, uint8_t *, size_t); void (*end)(uint32_t); } way = { near_make, near_drop, near_run, near_fresh, near_read, near_end };
#ifdef __linux__
#include "card.c"
#else
static void choose(void) {}
void kgl_card(int32_t wish, int32_t how) {}
void kgl_soon(const uint8_t *text, size_t n) {}
int32_t kgl_hold(int32_t wish, int32_t gpu) { return 1; }
uint64_t kgl_about(int32_t gpu) { answer(0); return 0; }
int32_t kgl_splits(void) { return near_splits(); }
int32_t kgl_drawn_by(void) { return 0; }
uint64_t kgl_gpu_words(void) { answer(0); return 0; }
int32_t kgl_gpu_likely(void) { return 0; }
uint64_t kgl_gpu_run(const uint8_t *calls, size_t n, const uint8_t *picture, size_t picture_n, int32_t pw, int32_t ph, int32_t asks) { return 0; }
int32_t kgl_gpu_read(uint32_t id, uint8_t *out, size_t n, int32_t opaque) { return 0; }
void kgl_gpu_drop(void) {}
#endif
int32_t kgl_make(uint32_t id, int32_t w, int32_t h, int32_t flags) { choose(); return way.make(id, w, h, flags); }
void kgl_drop(uint32_t id) { way.drop(id); }
uint64_t kgl_run(uint32_t id, const uint8_t *calls, size_t n, const uint8_t *picture, size_t picture_n, int32_t pw, int32_t ph) { return way.run(id, calls, n, picture, picture_n, pw, ph); }
int32_t kgl_fresh(uint32_t id) { return way.fresh(id); }
void kgl_read(uint32_t id, uint8_t *out, size_t n) { way.read(id, out, n); }
void kgl_end(uint32_t id) { way.end(id); }
