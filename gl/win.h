/* What gl.c needs from Windows: libraries by name, and the time a process has worked. */
#include <process.h>
#include <windows.h>
#define RTLD_NOW 0
#define RTLD_LOCAL 0
/* Names of its headers that gl.c uses for something else. */
#undef near
#undef far
#undef TEXT
/* A library finds the ones beside it, but only when its own path is written with the slashes of Windows. */
static void *dlopen(const char *name, int how) { wchar_t at[4096]; if (!MultiByteToWideChar(CP_UTF8, 0, name, -1, at, 4096)) return NULL; for (wchar_t *p = at; *p; p++) if (*p == '/') *p = '\\'; return LoadLibraryExW(at, NULL, LOAD_WITH_ALTERED_SEARCH_PATH); }
#define dlsym(lib, name) ((void *)GetProcAddress((HMODULE)(lib), name))
static void setenv(const char *k, const char *v, int over) { if (over || !getenv(k)) _putenv_s(k, v); }
/* The folder of the program, with a slash at its end. */
static int64_t program_folder(char *to, size_t n) {
    wchar_t at[4096]; int k = GetModuleFileNameW(NULL, at, 4096); if (k == 4096) return 0;
    while (k > 0 && at[k - 1] != '\\') k--;
    return k ? WideCharToMultiByte(CP_UTF8, 0, at, k, to, (int)n, NULL, NULL) : 0;
}
static double worked(void) { FILETIME a, b, c, d; GetProcessTimes(GetCurrentProcess(), &a, &b, &c, &d); return (((uint64_t)c.dwHighDateTime << 32 | c.dwLowDateTime) + ((uint64_t)d.dwHighDateTime << 32 | d.dwLowDateTime)) / 1e4; }
