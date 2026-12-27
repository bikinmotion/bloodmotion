#pragma once
#include <stddef.h>
#include <stdint.h>
#ifdef __cplusplus
extern "C"
#endif
/* The shader of `n` words so that a card works it out as SwiftShader does. The words stay where they are until the process ends. `nearest`: quotients and roots of the device are
   the nearest number by themselves, as those of a processor. */
const uint32_t *exact_shader(const uint32_t *code, size_t *n, int nearest);
