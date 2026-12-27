/* WebGL on a graphics card, and WebGPU, for Linux. Included at the end of gl.c.
   One process holds the card, and the pages of all drawing processes send it their WebGL calls. A driver takes a quarter of a second to open, seconds when many processes do it at
   once, and does not survive the copy of a process. So the first page starts the holder, which is this program with the word `hold`, and the holder keeps what that page sent.
   A copy of the page says how much of that lies behind it, and the holder repeats it in drawing contexts of its own.
   WebGPU (`gpu.c`) has a holder of the same kind for itself, also where the processor draws: its library starts threads, and those would not survive the copy either.
   Shaders draw noise out of the last digits of a sine, so the card has to work out every function to the last bit as Chrome's software driver does. `exact/` sees to that, `trial.c`
   compares, and a card that does not pass is left alone. When the card gives up in the middle, a drawing process ends with LOST and the film is made anew without it. Any other
   process starts itself again. */
#include <errno.h>
#include <fcntl.h>
#include <pthread.h>
#include <spawn.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <sys/uio.h>
#include "trial.c"
#ifndef SYS_close_range
#define SYS_close_range 436
#endif

/* What the user wants: no card, a card when there is a good one, a card in any case. SOFT is for tests: a holder that has the software driver. */
enum { OFF, AUTO, ON, SOFT };
/* What the holder says about its card: there is none, it draws like the software driver, it does not. */
enum { NONE, GOOD, ODD };
enum { MAKE, RUN, DROP, FRESH, READ, END };
/* The holder answers within so many seconds, or it never will. A copy may have to wait for others. */
enum { DOOR = 3, LOST = 77, PATIENCE = 600, OPENS = 60 };
/* So many bytes the holder keeps for copies of a page. A page that sends more is opened by each process for itself. */
static const uint64_t KEEPS = 1ull << 30;
/* A page that comes in: whose copy it is and how many messages lie behind it, or 0, and whether it will have copies itself. With it come a line to talk and a file for pictures. */
typedef struct { uint32_t of, keeps; uint64_t upto; } Hello;
typedef struct { int32_t state; uint32_t serial; char name[248]; } Welcome;
/* `n` bytes of calls and `picture_n` bytes of a picture follow. `room` is how many bytes a READ wants. */
typedef struct { uint32_t what, id; uint64_t n, picture_n, room; int32_t a, b, c, waits; } Msg;

static int take(int s, void *p, size_t n) {
    while (n) { ssize_t k = recv(s, p, n, MSG_WAITALL); if (k < 0 && errno == EINTR) continue; if (k <= 0) return 0; p = (char *)p + k; n -= k; }
    return 1;
}
static int give(int s, struct iovec *v, int n) {
    while (n) {
        struct msghdr m = { .msg_iov = v, .msg_iovlen = n }; ssize_t k = sendmsg(s, &m, MSG_NOSIGNAL);
        if (k < 0 && errno == EINTR) continue;
        if (k < 0) return 0;
        while (n && (size_t)k >= v->iov_len) { k -= v->iov_len; v++; n--; }
        if (n) { v->iov_base = (char *)v->iov_base + k; v->iov_len -= k; }
    }
    return 1;
}
static double now_ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }
static void shut(unsigned from) { if (syscall(SYS_close_range, from, ~0u, 0)) for (unsigned i = from; i < 4096; i++) close(i); }

/* ---- the holder ---- */
typedef struct Note { struct Note *next; Msg m; uint8_t body[]; } Note;
/* One page. `notes` and what follows belong to a page that will have copies: what it sent, and how many copies are reading that. */
typedef struct Lane {
    struct Lane *next; Hello hello; uint32_t serial; int line, file; uint8_t *px, *body; size_t px_n, body_n;
    Note *first, *last; uint64_t notes, bytes; int users, over, ended;
} Lane;
static Lane *lanes; static Welcome self; static double opened, compared, repeated; static long pictures;
static pthread_mutex_t gate = PTHREAD_MUTEX_INITIALIZER, queue = PTHREAD_MUTEX_INITIALIZER; static pthread_cond_t more = PTHREAD_COND_INITIALIZER;
/* Whether this process holds WebGPU and not WebGL. */
static int for_gpu;
#include "gpu.c"

static void forget(Lane *l) { while (l->first) { Note *n = l->first; l->first = n->next; free(n); } l->last = NULL; }
/* Does what a page asks for. A copy that catches up only needs what that leaves behind. */
static int act(Lane *l, const Msg *m, const uint8_t *body, int live) {
    int32_t r = 0; uint64_t k = 0; Ctx *c; const uint8_t *picture = m->picture_n ? body + m->n : NULL;
    switch (m->what) {
    case MAKE: r = near_make(m->id, m->a, m->b, m->c); break;
    case RUN: k = for_gpu ? gpu_run(body, m->n, picture, m->picture_n, m->a, m->b, live) : near_run(m->id, body, m->n, picture, m->picture_n, m->a, m->b); break;
    case DROP: if (for_gpu) gpu_drop(); else near_drop(m->id); break;
    case FRESH: r = near_fresh(m->id); break;
    case READ:
        if (!live) { if (!for_gpu) near_look(m->id); break; }
        if (m->room > l->px_n) {
            if (l->px) munmap(l->px, l->px_n);
            l->px = NULL; l->px_n = 0; void *p = ftruncate(l->file, m->room) ? MAP_FAILED : mmap(NULL, m->room, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_POPULATE, l->file, 0);
            if (p == MAP_FAILED) return 0;
            l->px = p; l->px_n = m->room;
        }
        __atomic_add_fetch(&pictures, 1, __ATOMIC_RELAXED); if (for_gpu) { r = gpu_show(m->id, l->px, m->room, m->a); break; }
        r = near_read(m->id, l->px, m->room);
        /* What went wrong so far. The page may ask for it later. */
        if ((c = find(m->id))) c->mistake = mistake(c);
        break;
    case END: near_end(m->id); break;
    }
    if (gpu_gone) return 0;
    if (!live) return 1;
    if (m->what == MAKE || m->what == FRESH || m->what == READ) return give(l->line, &(struct iovec){ &r, sizeof r }, 1);
    return !m->waits || give(l->line, (struct iovec[]){ { &k, sizeof k }, { reply, k } }, 2);
}
/* Goes through all that page `of` had sent when this copy of it was made. One copy after the other: drivers make shaders and textures no faster in many threads. Only pages with a device of their own go at once. */
static int catch_up(Lane *l, Lane *of) {
    Note *n = NULL; int good = 1, alone = for_gpu && each;
    if (!alone) pthread_mutex_lock(&queue);
    double t = now_ms();
    for (uint64_t i = 0; good && i < l->hello.upto; i++) {
        pthread_mutex_lock(&gate);
        Note *next; while (!(next = n ? n->next : of->first) && !of->over && !of->ended) pthread_cond_wait(&more, &gate);
        pthread_mutex_unlock(&gate);
        if (next) act(l, &next->m, next->body, 0); else good = 0;
        n = next;
    }
    repeated += now_ms() - t; if (!alone) pthread_mutex_unlock(&queue);
    return good;
}
/* Takes the next message. One of a page that will have copies is kept. */
static uint8_t *listen_to(Lane *l, Msg *m) {
    static uint8_t nothing[1]; if (!take(l->line, m, sizeof *m)) return NULL;
    size_t size = m->n + m->picture_n; int keeps = l->hello.keeps && !l->over; Note *n = NULL; uint8_t *to = nothing;
    if (keeps) { if (!(n = malloc(sizeof *n + size))) return NULL; n->next = NULL; n->m = *m; to = n->body; }
    else if (size > l->body_n) { free(l->body); l->body_n = size + size / 4; if (!(l->body = malloc(l->body_n))) return NULL; to = l->body; }
    else if (size) to = l->body;
    if (!take(l->line, to, size)) { free(n); return NULL; }
    if (!keeps) return to;
    pthread_mutex_lock(&gate);
    if (l->last) l->last->next = n; else l->first = n;
    l->last = n; l->notes++; l->bytes += sizeof *m + size; pthread_cond_broadcast(&more);
    pthread_mutex_unlock(&gate);
    return to;
}
static void *serve(void *x) {
    Lane *l = x, *of = NULL; Msg m; int good = !for_gpu || gpu_enter();
    if (good && l->hello.of) {
        pthread_mutex_lock(&gate); for (of = lanes; of && of->serial != l->hello.of; of = of->next) {} if (of) of->users++; pthread_mutex_unlock(&gate);
        good = of && catch_up(l, of);
        pthread_mutex_lock(&gate); if (of && !--of->users && (of->over || of->ended)) { forget(of); if (of->ended) free(of); } pthread_mutex_unlock(&gate);
    }
    Welcome w = self; w.serial = l->serial; if (!good) w.state = NONE;
    good &= give(l->line, &(struct iovec){ &w, sizeof w }, 1);
    for (uint8_t *body; good && (body = listen_to(l, &m)); ) {
        good = act(l, &m, body, 1);
        if (l->hello.keeps && !l->over && l->bytes > KEEPS) { pthread_mutex_lock(&gate); l->over = 1; if (!l->users) forget(l); pthread_cond_broadcast(&more); pthread_mutex_unlock(&gate); }
    }
    while (n_all) near_drop(all[0]->id);
    if (for_gpu) gpu_leave(); else egl.ReleaseThread();
    free(reply); free(room(0)); free(l->body); close(l->line); close(l->file); if (l->px) munmap(l->px, l->px_n);
    pthread_mutex_lock(&gate);
    l->ended = 1; pthread_cond_broadcast(&more); for (Lane **at = &lanes; *at; at = &(*at)->next) if (*at == l) { *at = l->next; break; }
    if (!l->users) { forget(l); free(l); }
    pthread_mutex_unlock(&gate);
    return NULL;
}
/* Waits for the next page at the door. 0 when the door is closed everywhere: then all pages have ended. */
static int greet(Hello *h, int *got) {
    union { struct cmsghdr head; char room[CMSG_SPACE(2 * sizeof(int))]; } c = { 0 }; struct iovec v = { h, sizeof *h }; ssize_t k;
    struct msghdr m = { .msg_iov = &v, .msg_iovlen = 1, .msg_control = &c, .msg_controllen = sizeof c };
    while ((k = recvmsg(DOOR, &m, MSG_CMSG_CLOEXEC)) < 0 && errno == EINTR) {}
    if (k <= 0) return 0;
    if (k != sizeof *h || !CMSG_FIRSTHDR(&m) || c.head.cmsg_len != CMSG_LEN(2 * sizeof(int))) { got[0] = -1; return 1; }
    memcpy(got, CMSG_DATA(&c.head), 2 * sizeof(int));
    return 1;
}
/* Opens the driver so that every shader goes through exact/ on its way to the card, and looks how good the card is. */
static void open_card(int wish) {
    char at[4096]; double t = now_ms(); holds = 1; on_card = wish != SOFT;
    if (!beside(at, sizeof at, "card")) return;
    setenv("VK_LAYER_PATH", at, 1); setenv("VK_INSTANCE_LAYERS", "VK_LAYER_BLOODMOTION_exact", 1);
    /* No layers of the machine, such as those that show frame rates. */
    setenv("VK_LOADER_LAYERS_DISABLE", "~implicit~", 1);
    if (!near_make(~0u, 16, 16, 0)) return;
    opened = now_ms() - t;
    const char *who = (const char *)gl.GetString(GL_RENDERER), *from, *to; if (!who) who = "";
    /* ANGLE (NVIDIA, Vulkan 1.4.312 (NVIDIA NVIDIA GeForce RTX 4090 (0x00002684)), NVIDIA-580.95.5.0). The maker stands there twice. */
    from = strstr(who, "Vulkan "); from = from ? strchr(from, '(') : NULL; to = from ? strstr(from, " (0x") : NULL;
    if (to) { from++; size_t k = strcspn(from, " ") + 1; if (from + k < to && !strncmp(from, from + k, k - 1)) from += k; }
    if (to) snprintf(self.name, sizeof self.name, "%.*s", (int)(to - from), from); else snprintf(self.name, sizeof self.name, "%s", who);
    /* A driver that draws on the processor would be a slower one of the kind we have. */
    if (wish == SOFT || !(strstr(who, "llvmpipe") || strstr(who, "SwiftShader"))) self.state = trial(getenv("BM_TIME") != NULL, 0) ? ODD : GOOD;
    near_drop(~0u); compared = now_ms() - t;
}
/* The whole life of the process that holds the card. With a wish below zero it only prints what trial.c compares with. */
int32_t kgl_hold(int32_t wish, int32_t gpu) {
    for_gpu = gpu; if (wish < 0) { if (near_make(1, 16, 16, 0)) trial(0, 1); return 0; }
    int kind = 0; socklen_t n = sizeof kind; if (getsockopt(DOOR, SOL_SOCKET, SO_TYPE, &kind, &n) || kind != SOCK_SEQPACKET) { fprintf(stderr, "`hold` is for pages that draw on a graphics card. They start it themselves.\n"); return 1; }
    shut(DOOR + 1); fcntl(DOOR, F_SETFD, FD_CLOEXEC);
    struct rlimit files; if (!getrlimit(RLIMIT_NOFILE, &files)) { files.rlim_cur = files.rlim_max; setrlimit(RLIMIT_NOFILE, &files); }
    /* Why a card cannot be opened is for those who asked for it. */
    int loud = wish == AUTO && !getenv("BM_TIME") ? dup(2) : -1, none = loud >= 0 ? open("/dev/null", O_WRONLY) : -1; if (none >= 0) { dup2(none, 2); close(none); }
    if (gpu) open_gpu(wish); else open_card(wish);
    if (loud >= 0) { dup2(loud, 2); close(loud); }
    int useful = self.state == GOOD || (self.state == ODD && (gpu || wish != AUTO)); Hello h; int got[2]; uint32_t serials = 0;
    while (greet(&h, got)) {
        if (got[0] < 0) continue;
        /* Whoever asks first hears why there will be no card. */
        if (!useful) { give(got[0], &(struct iovec){ &self, sizeof self }, 1); break; }
        Lane *l = calloc(1, sizeof *l); pthread_t t; pthread_attr_t a; if (!l) break;
        l->hello = h; l->line = got[0]; l->file = got[1]; l->serial = ++serials;
        pthread_mutex_lock(&gate); l->next = lanes; lanes = l; pthread_mutex_unlock(&gate);
        pthread_attr_init(&a); pthread_attr_setdetachstate(&a, PTHREAD_CREATE_DETACHED); if (pthread_create(&t, &a, serve, l)) break;
    }
    if (getenv("BM_TIME")) {
        struct timespec t; clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t); static const char *const states[] = { "none", "good", "odd" };
        fprintf(stderr, "holder of %s: %s (%s), open after %.0f ms, compared after %.0f ms, %u pages, %ld pictures, %.0f ms in repeating, %.0f ms of processor time\n", gpu ? "WebGPU" : "the card", self.name, states[self.state],
            opened, compared, serials, pictures, repeated, t.tv_sec * 1e3 + t.tv_nsec / 1e6);
    }
    /* To let go of the card takes a while. Whoever reads what this program says need not wait for that. */
    close(2); _exit(0);
}

/* ---- the pages ---- */
/* `piece` is set in a drawing process of a render, `keeps` where this process will split, `copy` in what came out of that. `sent` and `bytes` count the messages so far, `shown` the pictures. */
typedef struct { int wish, piece, keeps, silent, asked, chosen, met, copy, door, line, file, shown; uint64_t sent, bytes; uint8_t *px; size_t px_n; Welcome card; } Side;
/* What this process has to do with the holder of WebGL, and with that of WebGPU. `page` is the one that is spoken to. */
static Side to_gl = { .door = -1, .line = -1, .file = -1 }, to_gpu = { .door = -1, .line = -1, .file = -1 }, *page = &to_gl;

/* `how`: 1 for a drawing process of a render, 2 when it will split, 4 to say nothing. BM_GL_CARD=off, auto, on or soft goes before `wish`. */
void kgl_card(int32_t wish, int32_t how) {
    static const char *const words[] = { "off", "auto", "on", "soft" }; const char *said = getenv("BM_GL_CARD");
    for (int i = 0; said && i < 4; i++) if (!strcmp(said, words[i])) wish = i;
    for (int i = 0; i < 2; i++) { page = i ? &to_gl : &to_gpu; page->wish = wish; page->piece = how & 1; page->keeps = !!(how & 2); page->silent = !!(how & 4); }
}
/* Whether there may be a card for this page. */
static int likely(void) {
    struct dirent *e; int found = 0;
    if (page->wish != AUTO) return page->wish != OFF;
    if (!access("/dev/nvidiactl", R_OK | W_OK)) return 1;
    DIR *d = opendir("/dev/dri"); if (!d) return 0;
    while (!found && (e = readdir(d))) if (!strncmp(e->d_name, "renderD", 7)) found = !faccessat(dirfd(d), e->d_name, R_OK | W_OK, 0);
    closedir(d); return found;
}
/* Whether it makes sense to start a holder. BM_GL measures the software driver of WebGL. */
static int usable(void) {
    char at[4096]; const char *watched = getenv("BM_GL");
    if (page == &to_gpu) return beside(at, sizeof at, "libwebgpu_dawn.so") && !access(at, R_OK);
    return !(watched && *watched) && beside(at, sizeof at, "card/exact.json") && !access(at, R_OK) && likely();
}
/* The copy of a process has the door, but the line belongs to the page it was made of. */
static void apart(void) {
    for (int i = 0; i < 2; i++) {
        Side *p = i ? &to_gpu : &to_gl; p->copy = 1; if (p->line >= 0) { close(p->line); close(p->file); }
        if (p->px) munmap(p->px, p->px_n);
        p->line = p->file = -1; p->px = NULL; p->px_n = 0;
    }
}
static void patience(int seconds) { struct timeval t = { seconds, 0 }; setsockopt(page->line, SOL_SOCKET, SO_RCVTIMEO, &t, sizeof t); setsockopt(page->line, SOL_SOCKET, SO_SNDTIMEO, &t, sizeof t); }
/* Comes in at the door. Without waiting for the answer, so that the driver opens while the page does. */
static int knock(void) {
    int both[2] = { -1, -1 }, pair[2]; Hello h = { .keeps = page->keeps && !page->copy };
    if (page->copy && page->chosen) { h.of = page->card.serial; h.upto = page->sent; }
    if (page->door < 0 || socketpair(AF_UNIX, SOCK_STREAM | SOCK_CLOEXEC, 0, pair)) return 0;
    both[0] = pair[1]; both[1] = memfd_create("bloodmotion", MFD_CLOEXEC);
    union { struct cmsghdr head; char room[CMSG_SPACE(sizeof both)]; } c = { 0 }; struct iovec v = { &h, sizeof h };
    struct msghdr m = { .msg_iov = &v, .msg_iovlen = 1, .msg_control = &c, .msg_controllen = sizeof c };
    c.head.cmsg_level = SOL_SOCKET; c.head.cmsg_type = SCM_RIGHTS; c.head.cmsg_len = CMSG_LEN(sizeof both); memcpy(CMSG_DATA(&c.head), both, sizeof both);
    int good = both[1] >= 0 && sendmsg(page->door, &m, MSG_NOSIGNAL) == sizeof h; close(pair[1]);
    if (!good) { close(pair[0]); if (both[1] >= 0) close(both[1]); return 0; }
    page->line = pair[0]; page->file = both[1]; patience(PATIENCE);
    return 1;
}
/* Starts the holder. It ends when the door is closed everywhere, which is when this process and its copies have ended. */
static void begin(void) {
    if (page->asked || page->copy || !usable()) return;
    int door[2]; page->asked = 1; if (socketpair(AF_UNIX, SOCK_SEQPACKET | SOCK_CLOEXEC, 0, door)) return;
    posix_spawn_file_actions_t to; posix_spawn_file_actions_init(&to); pid_t pid; char wish[] = { '0' + page->wish, 0 };
    posix_spawn_file_actions_addopen(&to, 0, "/dev/null", O_RDONLY, 0); posix_spawn_file_actions_addopen(&to, 1, "/dev/null", O_WRONLY, 0); posix_spawn_file_actions_adddup2(&to, door[1], DOOR);
    /* What drawing processes are told about threads is not meant for the holder. */
    static const char *const ours[] = { "BLOOD_THREADS=", "BM_GL_ALONE=", "LP_NUM_THREADS=" }; int n = 0, k = 0; while (environ[n]) n++;
    char **env = calloc(n + 1, sizeof *env), *words[] = { "bloodmotion", "hold", wish, page == &to_gpu ? "gpu" : NULL, NULL };
    for (int i = 0; env && i < n; i++) { int mine = 0; for (int j = 0; j < 3; j++) mine |= !strncmp(environ[i], ours[j], strlen(ours[j])); if (!mine) env[k++] = environ[i]; }
    int good = env && !posix_spawn(&pid, "/proc/self/exe", &to, NULL, words, env);
    posix_spawn_file_actions_destroy(&to); free(env); close(door[1]);
    if (!good) { close(door[0]); return; }
    static int told; if (!told++) pthread_atfork(NULL, NULL, apart);
    page->door = door[0]; knock();
}
/* `text` is a part of the page. When it speaks of WebGL or WebGPU the driver starts to open right away. Many libraries can do both, so only a page that says it needs WebGPU gets it from the processor. */
void kgl_soon(const uint8_t *text, size_t n) {
    static const char *const words[] = { "webgl", "WebGL", "three.", "navigator.gpu", "data-requires-webgpu" };
    for (int i = 0; i < 5; i++) { page = i < 3 ? &to_gl : &to_gpu; if (!page->asked && !page->copy && (i == 4 || likely()) && memmem(text, n, words[i], strlen(words[i]))) begin(); }
}
/* The card is gone, and with it everything the page had there. When it was the software driver, there is nothing else to try. */
static void lost(void) {
    if (page == &to_gpu && page->card.state != GOOD) { fprintf(stderr, "The processor could not go on with drawing WebGPU.\n"); _exit(1); }
    if (page->piece || page->copy) _exit(LOST);
    if (!page->silent) fprintf(stderr, "%s on the graphics card failed. Starting again without it.\n", page == &to_gpu ? "WebGPU" : "WebGL");
    size_t room = 4 << 20, n = 0, k = 0; char *text = malloc(room + 1), **words = calloc(room / 2, sizeof *words); FILE *f = fopen("/proc/self/cmdline", "r");
    if (text && words && f) { n = fread(text, 1, room, f); text[n] = 0; for (char *w = text; w < text + n && k < room / 2 - 1; w += strlen(w) + 1) words[k++] = w; }
    setenv("BM_GL_CARD", "off", 1); shut(3); if (k) execv("/proc/self/exe", words);
    _exit(LOST);
}
/* A copy comes in when it first has something to say. */
static void say(Msg m, const void *calls, const void *picture) {
    Welcome w; if (page->line < 0 && !(knock() && take(page->line, &w, sizeof w) && w.state != NONE)) lost();
    page->sent++; page->bytes += sizeof m + m.n + m.picture_n;
    if (!give(page->line, (struct iovec[]){ { &m, sizeof m }, { (void *)calls, m.n }, { (void *)picture, m.picture_n } }, 3)) lost();
}
static int32_t heard(void) { int32_t r = 0; if (!take(page->line, &r, sizeof r)) lost(); return r; }
/* Takes over the pixels that the holder has put into the common file. */
static void take_picture(uint8_t *out, size_t n) {
    if (n > page->px_n) {
        if (page->px) munmap(page->px, page->px_n);
        page->px = mmap(NULL, n, PROT_READ, MAP_SHARED | MAP_POPULATE, page->file, 0); page->px_n = n; if (page->px == MAP_FAILED) { page->px = NULL; lost(); }
    }
    memcpy(out, page->px, n); page->shown++;
}
static int32_t far_make(uint32_t id, int32_t w, int32_t h, int32_t flags) { page = &to_gl; say((Msg){ .what = MAKE, .id = id, .a = w, .b = h, .c = flags }, NULL, NULL); if (!heard()) lost(); return 1; }
static void far_drop(uint32_t id) { page = &to_gl; say((Msg){ .what = DROP, .id = id }, NULL, NULL); }
static uint64_t far_run(uint32_t id, const uint8_t *calls, size_t n, const uint8_t *picture, size_t picture_n, int32_t pw, int32_t ph) {
    /* Only the last call of a buffer can be a question. Everything else goes on without waiting for the card. */
    int asks = 0; for (const int32_t *p = (const int32_t *)calls, *end = p + n / 4; end - p >= 2 && p[1] >= 0 && p[1] <= end - p - 2; p += 2 + p[1]) asks = p[0] >= OP_attached;
    page = &to_gl; uint64_t k = 0; reply_len = 0; if (picture_n < (size_t)pw * ph * 4) picture_n = 0;
    say((Msg){ .what = RUN, .id = id, .n = n, .picture_n = picture_n, .a = pw, .b = ph, .waits = asks }, calls, picture);
    if (asks && (!take(page->line, &k, sizeof k) || !take(page->line, answer(k), k))) lost();
    return k;
}
static int32_t far_fresh(uint32_t id) { page = &to_gl; say((Msg){ .what = FRESH, .id = id }, NULL, NULL); return heard(); }
static int32_t far_read(uint32_t id, uint8_t *out, size_t n) {
    page = &to_gl; say((Msg){ .what = READ, .id = id, .room = n }, NULL, NULL); if (!heard()) return 0;
    take_picture(out, n);
    return 1;
}
static void far_end(uint32_t id) { page = &to_gl; say((Msg){ .what = END, .id = id }, NULL, NULL); }
/* Waits until the holder says what it has, which it does once. */
static Welcome hear(void) {
    begin(); page->chosen = 1; Welcome w = { .state = NONE }; if (page->met) return page->card;
    if (page->line >= 0 || knock()) { patience(OPENS); if (!take(page->line, &w, sizeof w)) w.state = NONE; patience(PATIENCE); page->met = 1; }
    return page->card = w;
}
/* Decides when the page makes its first drawing context. After that it stays there. */
static void choose(void) {
    if (to_gl.chosen) return;
    page = &to_gl; Welcome w = hear();
    if (w.state == GOOD || (w.state == ODD && page->wish != AUTO)) { way.make = far_make; way.drop = far_drop; way.run = far_run; way.fresh = far_fresh; way.read = far_read; way.end = far_end; }
    else if (page->line >= 0) { close(page->line); close(page->file); page->line = page->file = -1; }
    if (page->wish < ON || page->silent) return;
    if (w.state == NONE) fprintf(stderr, "No graphics card that can draw WebGL was found, so the processor draws it.\n");
    if (w.state == ODD) fprintf(stderr, "WebGL on %s does not come out exactly as in Chrome's software driver.\n", w.name);
}
/* What there is to say about the card of this machine, for WebGL or for WebGPU: how good it is, and its name. For a process that draws nothing with it. */
uint64_t kgl_about(int32_t gpu) {
    if (gpu) { page = &to_gpu; hear(); } else { to_gl.chosen = 0; choose(); }
    Welcome w = gpu ? to_gpu.card : to_gl.card;
    text(w.state == GOOD ? "good" : w.state == ODD ? "odd" : "none"); size_t n = reply_len, k = strnlen(w.name, sizeof w.name); if (!k) return n;
    char both[300]; k = snprintf(both, sizeof both, "%.*s %.*s", (int)n, (char *)reply, (int)k, w.name); memcpy(answer(k), both, k); return k;
}
int32_t kgl_splits(void) { return near_splits() && to_gl.bytes <= KEEPS && to_gpu.bytes <= KEEPS; }
/* Which kind of holder drew what the page has shown: 0 none, 1 one with a card, 2 one that draws WebGPU without. Many pages only look whether there is WebGL. */
int32_t kgl_drawn_by(void) { return to_gpu.shown > 0 && to_gpu.card.state == ODD ? 2 : to_gl.shown > 0 || to_gpu.shown > 0; }

/* The calls and words of WebGPU, or nothing where its library is not there. */
uint64_t kgl_gpu_words(void) { page = &to_gpu; char *lists = usable() ? gpu_lists() : NULL; text(lists); free(lists); return reply_len; }
int32_t kgl_gpu_likely(void) { page = &to_gpu; return likely(); }
/* Hands over calls of WebGPU, with the picture that one of them needs. Gives how many bytes it answers with, when the last one is a question. */
uint64_t kgl_gpu_run(const uint8_t *calls, size_t n, const uint8_t *picture, size_t picture_n, int32_t pw, int32_t ph, int32_t asks) {
    page = &to_gpu; uint64_t k = 0; reply_len = 0; if (!page->chosen) hear();
    if (page->card.state == NONE) return 0;
    if (picture_n < (size_t)pw * ph * 4) picture_n = 0;
    say((Msg){ .what = RUN, .n = n, .picture_n = picture_n, .a = pw, .b = ph, .waits = asks }, calls, picture);
    if (asks && (!take(page->line, &k, sizeof k) || !take(page->line, answer(k), k))) lost();
    return k;
}
/* The pixels of a canvas that WebGPU draws. 0 when there are none, 2 when the page made mistakes that nobody has looked at. */
int32_t kgl_gpu_read(uint32_t id, uint8_t *out, size_t n, int32_t opaque) {
    page = &to_gpu; if (page->card.state == NONE) return 0;
    say((Msg){ .what = READ, .id = id, .room = n, .a = opaque }, NULL, NULL); int32_t r = heard(); if (r) take_picture(out, n);
    return r;
}
/* Lets go of all that this page has there. */
void kgl_gpu_drop(void) { page = &to_gpu; if (page->sent && page->line >= 0) say((Msg){ .what = DROP }, NULL, NULL); }
