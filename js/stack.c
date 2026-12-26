/* For macOS only. JavaScriptCore asks the system which stack its thread runs on, once, and stops when it finds itself elsewhere. Scripts run on a stack
   of our own, so for that thread the answer is ours. The system takes such a replacement from a library, and passes over one in the program itself. */
#include <pthread.h>
#include <stddef.h>
static pthread_t whose; static char *ours; static size_t bytes;
void kjs_stack_is(char *top, size_t n) { whose = pthread_self(); ours = top; bytes = n; }
static void *top_of(pthread_t t) { return ours && pthread_equal(t, whose) ? ours : pthread_get_stackaddr_np(t); }
static size_t size_of(pthread_t t) { return ours && pthread_equal(t, whose) ? bytes : pthread_get_stacksize_np(t); }
__attribute__((used, section("__DATA,__interpose"))) static struct { const void *new, *old; } instead[] = {
    { (const void *)top_of, (const void *)pthread_get_stackaddr_np }, { (const void *)size_of, (const void *)pthread_get_stacksize_np } };
