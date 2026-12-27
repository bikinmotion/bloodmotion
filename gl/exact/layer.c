/* A layer between the Vulkan loader and the driver of a card. Every shader goes through exact.cpp on its way, everything else passes by. The holder of the card (card.c) names it in
   VK_INSTANCE_LAYERS. With BM_GL_SHADERS=<folder> it also writes down what came in and what went out. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <vulkan/vk_layer.h>
#include <vulkan/vulkan.h>
#include "exact.h"

/* The holder opens one card once, so there is one of each. */
static PFN_vkGetInstanceProcAddr next_instance; static PFN_vkGetDeviceProcAddr next_device; static PFN_vkCreateShaderModule next_module; static VkInstance instance; static int processor;

static void keep(int k, const char *what, const uint32_t *code, size_t bytes) {
    const char *to = getenv("BM_GL_SHADERS"); char name[4096]; if (!to || !*to) return;
    snprintf(name, sizeof name, "%s/%d-%s.spv", to, k, what); FILE *f = fopen(name, "wb"); if (f) { fwrite(code, 1, bytes, f); fclose(f); }
}
static VKAPI_ATTR VkResult VKAPI_CALL create_module(VkDevice d, const VkShaderModuleCreateInfo *i, const VkAllocationCallbacks *a, VkShaderModule *to) {
    static int count; VkShaderModuleCreateInfo j = *i; size_t n = i->codeSize / 4; int k = __atomic_fetch_add(&count, 1, __ATOMIC_RELAXED);
    j.pCode = exact_shader(i->pCode, &n, processor); j.codeSize = n * 4; keep(k, "in", i->pCode, i->codeSize); keep(k, "out", j.pCode, j.codeSize);
    return next_module(d, &j, a, to);
}
static VKAPI_ATTR VkResult VKAPI_CALL create_instance(const VkInstanceCreateInfo *i, const VkAllocationCallbacks *a, VkInstance *to) {
    VkLayerInstanceCreateInfo *link = (void *)i->pNext; while (link && !(link->sType == VK_STRUCTURE_TYPE_LOADER_INSTANCE_CREATE_INFO && link->function == VK_LAYER_LINK_INFO)) link = (void *)link->pNext;
    if (!link) return VK_ERROR_INITIALIZATION_FAILED;
    next_instance = link->u.pLayerInfo->pfnNextGetInstanceProcAddr; link->u.pLayerInfo = link->u.pLayerInfo->pNext;
    PFN_vkCreateInstance create = (PFN_vkCreateInstance)next_instance(NULL, "vkCreateInstance"); if (!create) return VK_ERROR_INITIALIZATION_FAILED;
    VkResult r = create(i, a, to); if (r == VK_SUCCESS) instance = *to;
    return r;
}
static VKAPI_ATTR VkResult VKAPI_CALL create_device(VkPhysicalDevice card, const VkDeviceCreateInfo *i, const VkAllocationCallbacks *a, VkDevice *to) {
    VkLayerDeviceCreateInfo *link = (void *)i->pNext; while (link && !(link->sType == VK_STRUCTURE_TYPE_LOADER_DEVICE_CREATE_INFO && link->function == VK_LAYER_LINK_INFO)) link = (void *)link->pNext;
    if (!link) return VK_ERROR_INITIALIZATION_FAILED;
    PFN_vkCreateDevice create = (PFN_vkCreateDevice)link->u.pLayerInfo->pfnNextGetInstanceProcAddr(instance, "vkCreateDevice"); next_device = link->u.pLayerInfo->pfnNextGetDeviceProcAddr;
    link->u.pLayerInfo = link->u.pLayerInfo->pNext; if (!create) return VK_ERROR_INITIALIZATION_FAILED;
    /* The software driver goes through here in tests. */
    PFN_vkGetPhysicalDeviceProperties ask = (PFN_vkGetPhysicalDeviceProperties)next_instance(instance, "vkGetPhysicalDeviceProperties"); VkPhysicalDeviceProperties about = { 0 }; if (ask) ask(card, &about);
    processor = about.deviceType == VK_PHYSICAL_DEVICE_TYPE_CPU;
    VkResult r = create(card, i, a, to); if (r == VK_SUCCESS) next_module = (PFN_vkCreateShaderModule)next_device(*to, "vkCreateShaderModule");
    return r;
}
static VKAPI_ATTR PFN_vkVoidFunction VKAPI_CALL device_function(VkDevice d, const char *name) {
    if (!strcmp(name, "vkGetDeviceProcAddr")) return (PFN_vkVoidFunction)device_function;
    if (!strcmp(name, "vkCreateShaderModule")) return (PFN_vkVoidFunction)create_module;
    return next_device ? next_device(d, name) : NULL;
}
static VKAPI_ATTR PFN_vkVoidFunction VKAPI_CALL instance_function(VkInstance i, const char *name) {
    static const struct { const char *name; PFN_vkVoidFunction f; } ours[] = { { "vkGetInstanceProcAddr", (PFN_vkVoidFunction)instance_function }, { "vkCreateInstance", (PFN_vkVoidFunction)create_instance },
        { "vkCreateDevice", (PFN_vkVoidFunction)create_device }, { "vkGetDeviceProcAddr", (PFN_vkVoidFunction)device_function }, { "vkCreateShaderModule", (PFN_vkVoidFunction)create_module } };
    for (size_t k = 0; k < sizeof ours / sizeof *ours; k++) if (!strcmp(name, ours[k].name)) return ours[k].f;
    return next_instance ? next_instance(i, name) : NULL;
}
__attribute__((visibility("default"))) VKAPI_ATTR VkResult VKAPI_CALL vkNegotiateLoaderLayerInterfaceVersion(VkNegotiateLayerInterface *v) {
    if (v->loaderLayerInterfaceVersion < 2) return VK_ERROR_INITIALIZATION_FAILED;
    v->loaderLayerInterfaceVersion = 2; v->pfnGetInstanceProcAddr = instance_function; v->pfnGetDeviceProcAddr = device_function; v->pfnGetPhysicalDeviceProcAddr = NULL;
    return VK_SUCCESS;
}
