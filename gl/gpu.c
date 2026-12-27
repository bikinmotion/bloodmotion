/* WebGPU on Dawn, the library that Chrome has for it. Included by card.c: only the holder runs it, with one device for the pages of all drawing processes.
   webgpu.js writes down what a page calls, and `gpu_run` says it to Dawn. Things have the numbers that the page gave them. Each page has a thread of its own here, and Dawn keeps the
   errors of every thread apart. Without a card Dawn draws with SwiftShader, as HyperFrames does when it may. */
#include <math.h>
#include "dawn/webgpu.h"

/* What a page can hold. Each kind has its own function to let go. */
#define KINDS(X) X(Buffer) X(Texture) X(TextureView) X(Sampler) X(BindGroupLayout) X(BindGroup) X(PipelineLayout) X(ShaderModule) X(ComputePipeline) X(RenderPipeline) X(CommandEncoder) X(CommandBuffer) \
    X(RenderPassEncoder) X(ComputePassEncoder) X(RenderBundleEncoder) X(RenderBundle) X(QuerySet) X(ExternalTexture)
#define DAWN(X) X(CreateInstance) X(InstanceRelease) X(InstanceRequestAdapter) X(InstanceWaitAny) X(InstanceGetWGSLLanguageFeatures) X(AdapterRelease) X(AdapterGetInfo) X(AdapterGetFeatures) X(AdapterGetLimits) X(AdapterHasFeature) \
    X(AdapterRequestDevice) X(DeviceGetQueue) X(DeviceDestroy) X(DeviceRelease) X(QueueRelease) X(DevicePushErrorScope) X(DevicePopErrorScope) X(DeviceCreateBuffer) X(DeviceCreateTexture) X(DeviceCreateSampler) X(DeviceCreateBindGroupLayout) X(DeviceCreateBindGroup) \
    X(DeviceCreatePipelineLayout) X(DeviceCreateShaderModule) X(DeviceCreateComputePipeline) X(DeviceCreateRenderPipeline) X(DeviceCreateCommandEncoder) X(DeviceCreateRenderBundleEncoder) X(DeviceCreateQuerySet) \
    X(DeviceCreateExternalTexture) X(BufferMapAsync) X(BufferGetMappedRange) X(BufferGetConstMappedRange) X(BufferGetMapState) X(BufferUnmap) X(BufferDestroy) X(TextureCreateView) X(TextureDestroy) X(TextureAddRef) \
    X(QuerySetDestroy) X(ShaderModuleGetCompilationInfo) X(ComputePipelineGetBindGroupLayout) X(RenderPipelineGetBindGroupLayout) X(QueueSubmit) X(QueueWriteBuffer) X(QueueWriteTexture) X(QueueCopyTextureForBrowser) \
    X(CommandEncoderBeginRenderPass) X(CommandEncoderBeginComputePass) X(CommandEncoderCopyBufferToBuffer) X(CommandEncoderCopyBufferToTexture) X(CommandEncoderCopyTextureToBuffer) X(CommandEncoderCopyTextureToTexture) \
    X(CommandEncoderClearBuffer) X(CommandEncoderResolveQuerySet) X(CommandEncoderWriteTimestamp) X(CommandEncoderFinish) X(RenderPassEncoderSetPipeline) X(RenderPassEncoderSetBindGroup) X(RenderPassEncoderSetVertexBuffer) \
    X(RenderPassEncoderSetIndexBuffer) X(RenderPassEncoderDraw) X(RenderPassEncoderDrawIndexed) X(RenderPassEncoderDrawIndirect) X(RenderPassEncoderDrawIndexedIndirect) X(RenderPassEncoderMultiDrawIndirect) \
    X(RenderPassEncoderMultiDrawIndexedIndirect) X(RenderPassEncoderExecuteBundles) X(RenderPassEncoderSetViewport) X(RenderPassEncoderSetScissorRect) X(RenderPassEncoderSetBlendConstant) X(RenderPassEncoderSetStencilReference) \
    X(RenderPassEncoderBeginOcclusionQuery) X(RenderPassEncoderEndOcclusionQuery) X(RenderPassEncoderSetImmediates) X(RenderPassEncoderWriteTimestamp) X(RenderPassEncoderEnd) X(ComputePassEncoderSetPipeline) \
    X(ComputePassEncoderSetBindGroup) X(ComputePassEncoderDispatchWorkgroups) X(ComputePassEncoderDispatchWorkgroupsIndirect) X(ComputePassEncoderSetImmediates) X(ComputePassEncoderWriteTimestamp) X(ComputePassEncoderEnd) \
    X(RenderBundleEncoderSetPipeline) X(RenderBundleEncoderSetBindGroup) X(RenderBundleEncoderSetVertexBuffer) X(RenderBundleEncoderSetIndexBuffer) X(RenderBundleEncoderDraw) X(RenderBundleEncoderDrawIndexed) \
    X(RenderBundleEncoderDrawIndirect) X(RenderBundleEncoderDrawIndexedIndirect) X(RenderBundleEncoderSetImmediates) X(RenderBundleEncoderFinish)
#define X(n) typeof(wgpu##n) *n;
#define R(n) typeof(wgpu##n##Release) *n##Release;
static struct { DAWN(X) KINDS(R) } wg;
#undef X
#undef R
/* The calls of a page. webgpu.js gets this list and writes the place in it. */
#define ORDERS(X) X(about) X(free) X(destroy) X(buffer) X(texture) X(view) X(sampler) X(layout) X(group) X(plan) X(shader) X(messages) X(compute) X(render) X(layoutOf) X(queries) X(external) X(encoder) X(bundler) \
    X(push) X(pop) X(wrong) X(write) X(fill) X(read) X(upload) X(picture) X(submit) X(now) X(done) X(close) X(renderPass) X(computePass) X(copyBuffer) X(toTexture) X(toBuffer) X(copyTexture) X(clear) X(resolve) X(stamp) X(finish) X(end) \
    X(pipeline) X(bind) X(vertices) X(indices) X(draw) X(drawIndexed) X(drawFrom) X(drawMany) X(bundles) X(viewport) X(scissor) X(blend) X(stencil) X(query) X(queryEnd) X(dispatch) X(dispatchFrom) X(immediates)
#define X(n) W_##n,
enum { ORDERS(X) W_COUNT };
#undef X
/* The words of WebGPU with Dawn's numbers for them. In a page `rgba8unorm-srgb` stands for RGBA8UnormSrgb. */
#define WORDS(X) X(AddressMode, ClampToEdge) X(AddressMode, Repeat) X(AddressMode, MirrorRepeat) X(BlendFactor, Zero) X(BlendFactor, One) X(BlendFactor, Src) X(BlendFactor, OneMinusSrc) X(BlendFactor, SrcAlpha) X(BlendFactor, OneMinusSrcAlpha) \
    X(BlendFactor, Dst) X(BlendFactor, OneMinusDst) X(BlendFactor, DstAlpha) X(BlendFactor, OneMinusDstAlpha) X(BlendFactor, SrcAlphaSaturated) X(BlendFactor, Constant) X(BlendFactor, OneMinusConstant) X(BlendFactor, Src1) \
    X(BlendFactor, OneMinusSrc1) X(BlendFactor, Src1Alpha) X(BlendFactor, OneMinusSrc1Alpha) X(BlendOperation, Add) X(BlendOperation, Subtract) X(BlendOperation, ReverseSubtract) X(BlendOperation, Min) X(BlendOperation, Max) \
    X(BufferBindingType, Uniform) X(BufferBindingType, Storage) X(BufferBindingType, ReadOnlyStorage) X(CompareFunction, Never) X(CompareFunction, Less) X(CompareFunction, Equal) X(CompareFunction, LessEqual) X(CompareFunction, Greater) \
    X(CompareFunction, NotEqual) X(CompareFunction, GreaterEqual) X(CompareFunction, Always) X(CullMode, None) X(CullMode, Front) X(CullMode, Back) X(ErrorFilter, Validation) X(ErrorFilter, OutOfMemory) X(ErrorFilter, Internal) \
    X(FilterMode, Nearest) X(FilterMode, Linear) X(FrontFace, CCW) X(FrontFace, CW) X(IndexFormat, Uint16) X(IndexFormat, Uint32) X(LoadOp, Load) X(LoadOp, Clear) X(MipmapFilterMode, Nearest) X(MipmapFilterMode, Linear) \
    X(PrimitiveTopology, PointList) X(PrimitiveTopology, LineList) X(PrimitiveTopology, LineStrip) X(PrimitiveTopology, TriangleList) X(PrimitiveTopology, TriangleStrip) X(QueryType, Occlusion) X(QueryType, Timestamp) \
    X(SamplerBindingType, Filtering) X(SamplerBindingType, NonFiltering) X(SamplerBindingType, Comparison) X(StencilOperation, Keep) X(StencilOperation, Zero) X(StencilOperation, Replace) X(StencilOperation, Invert) \
    X(StencilOperation, IncrementClamp) X(StencilOperation, DecrementClamp) X(StencilOperation, IncrementWrap) X(StencilOperation, DecrementWrap) X(StorageTextureAccess, WriteOnly) X(StorageTextureAccess, ReadOnly) \
    X(StorageTextureAccess, ReadWrite) X(StoreOp, Store) X(StoreOp, Discard) X(TextureAspect, All) X(TextureAspect, StencilOnly) X(TextureAspect, DepthOnly) X(TextureDimension, 1D) X(TextureDimension, 2D) X(TextureDimension, 3D) \
    X(TextureSampleType, Float) X(TextureSampleType, UnfilterableFloat) X(TextureSampleType, Depth) X(TextureSampleType, Sint) X(TextureSampleType, Uint) X(TextureViewDimension, 1D) X(TextureViewDimension, 2D) \
    X(TextureViewDimension, 2DArray) X(TextureViewDimension, Cube) X(TextureViewDimension, CubeArray) X(TextureViewDimension, 3D) X(VertexStepMode, Vertex) X(VertexStepMode, Instance) FORMATS(X) VERTICES(X) FEATURES(X) LANGUAGE(X)
#define FORMATS(X) F_(X, R8Unorm) F_(X, R8Snorm) F_(X, R8Uint) F_(X, R8Sint) F_(X, R16Unorm) F_(X, R16Snorm) F_(X, R16Uint) F_(X, R16Sint) F_(X, R16Float) F_(X, RG8Unorm) F_(X, RG8Snorm) F_(X, RG8Uint) F_(X, RG8Sint) F_(X, R32Float) F_(X, R32Uint) F_(X, R32Sint) \
    F_(X, RG16Unorm) F_(X, RG16Snorm) F_(X, RG16Uint) F_(X, RG16Sint) F_(X, RG16Float) F_(X, RGBA8Unorm) F_(X, RGBA8UnormSrgb) F_(X, RGBA8Snorm) F_(X, RGBA8Uint) F_(X, RGBA8Sint) F_(X, BGRA8Unorm) F_(X, BGRA8UnormSrgb) F_(X, RGB10A2Uint) \
    F_(X, RGB10A2Unorm) F_(X, RG11B10Ufloat) F_(X, RGB9E5Ufloat) F_(X, RG32Float) F_(X, RG32Uint) F_(X, RG32Sint) F_(X, RGBA16Unorm) F_(X, RGBA16Snorm) F_(X, RGBA16Uint) F_(X, RGBA16Sint) F_(X, RGBA16Float) F_(X, RGBA32Float) \
    F_(X, RGBA32Uint) F_(X, RGBA32Sint) F_(X, Stencil8) F_(X, Depth16Unorm) F_(X, Depth24Plus) F_(X, Depth24PlusStencil8) F_(X, Depth32Float) F_(X, Depth32FloatStencil8) F_(X, BC1RGBAUnorm) F_(X, BC1RGBAUnormSrgb) F_(X, BC2RGBAUnorm) \
    F_(X, BC2RGBAUnormSrgb) F_(X, BC3RGBAUnorm) F_(X, BC3RGBAUnormSrgb) F_(X, BC4RUnorm) F_(X, BC4RSnorm) F_(X, BC5RGUnorm) F_(X, BC5RGSnorm) F_(X, BC6HRGBUfloat) F_(X, BC6HRGBFloat) F_(X, BC7RGBAUnorm) F_(X, BC7RGBAUnormSrgb) \
    F_(X, ETC2RGB8Unorm) F_(X, ETC2RGB8UnormSrgb) F_(X, ETC2RGB8A1Unorm) F_(X, ETC2RGB8A1UnormSrgb) F_(X, ETC2RGBA8Unorm) F_(X, ETC2RGBA8UnormSrgb) F_(X, EACR11Unorm) F_(X, EACR11Snorm) F_(X, EACRG11Unorm) F_(X, EACRG11Snorm) \
    F_(X, ASTC4x4Unorm) F_(X, ASTC4x4UnormSrgb) F_(X, ASTC5x4Unorm) F_(X, ASTC5x4UnormSrgb) F_(X, ASTC5x5Unorm) F_(X, ASTC5x5UnormSrgb) F_(X, ASTC6x5Unorm) F_(X, ASTC6x5UnormSrgb) F_(X, ASTC6x6Unorm) F_(X, ASTC6x6UnormSrgb) \
    F_(X, ASTC8x5Unorm) F_(X, ASTC8x5UnormSrgb) F_(X, ASTC8x6Unorm) F_(X, ASTC8x6UnormSrgb) F_(X, ASTC8x8Unorm) F_(X, ASTC8x8UnormSrgb) F_(X, ASTC10x5Unorm) F_(X, ASTC10x5UnormSrgb) F_(X, ASTC10x6Unorm) F_(X, ASTC10x6UnormSrgb) \
    F_(X, ASTC10x8Unorm) F_(X, ASTC10x8UnormSrgb) F_(X, ASTC10x10Unorm) F_(X, ASTC10x10UnormSrgb) F_(X, ASTC12x10Unorm) F_(X, ASTC12x10UnormSrgb) F_(X, ASTC12x12Unorm) F_(X, ASTC12x12UnormSrgb)
#define F_(X, n) X(TextureFormat, n)
#define VERTICES(X) V_(X, Uint8) V_(X, Uint8x2) V_(X, Uint8x4) V_(X, Sint8) V_(X, Sint8x2) V_(X, Sint8x4) V_(X, Unorm8) V_(X, Unorm8x2) V_(X, Unorm8x4) V_(X, Snorm8) V_(X, Snorm8x2) V_(X, Snorm8x4) V_(X, Uint16) V_(X, Uint16x2) V_(X, Uint16x4) V_(X, Sint16) \
    V_(X, Sint16x2) V_(X, Sint16x4) V_(X, Unorm16) V_(X, Unorm16x2) V_(X, Unorm16x4) V_(X, Snorm16) V_(X, Snorm16x2) V_(X, Snorm16x4) V_(X, Float16) V_(X, Float16x2) V_(X, Float16x4) V_(X, Float32) V_(X, Float32x2) V_(X, Float32x3) V_(X, Float32x4) \
    V_(X, Uint32) V_(X, Uint32x2) V_(X, Uint32x3) V_(X, Uint32x4) V_(X, Sint32) V_(X, Sint32x2) V_(X, Sint32x3) V_(X, Sint32x4) V_(X, Unorm10_10_10_2) V_(X, Unorm8x4BGRA) V_(X, Snorm10_10_10_2)
#define V_(X, n) X(VertexFormat, n)
/* What Chrome offers to pages, except for tables of resources and matrices over subgroups, which are still being tried there. */
#define FEATURES(X) X(FeatureName, CoreFeaturesAndLimits) X(FeatureName, DepthClipControl) X(FeatureName, Depth32FloatStencil8) X(FeatureName, TextureCompressionBC) X(FeatureName, TextureCompressionBCSliced3D) X(FeatureName, TextureCompressionETC2) \
    X(FeatureName, TextureCompressionASTC) X(FeatureName, TextureCompressionASTCSliced3D) X(FeatureName, TimestampQuery) X(FeatureName, IndirectFirstInstance) X(FeatureName, ShaderF16) X(FeatureName, RG11B10UfloatRenderable) \
    X(FeatureName, BGRA8UnormStorage) X(FeatureName, Float32Filterable) X(FeatureName, Float32Blendable) X(FeatureName, ClipDistances) X(FeatureName, DualSourceBlending) X(FeatureName, Subgroups) X(FeatureName, TextureFormatsTier1) \
    X(FeatureName, TextureFormatsTier2) X(FeatureName, PrimitiveIndex) X(FeatureName, TextureComponentSwizzle) X(FeatureName, SubgroupSizeControl) X(FeatureName, TextureCompressionUnaligned) X(FeatureName, AtomicVec2uMinMax) \
    X(FeatureName, ChromiumExperimentalTimestampQueryInsidePasses) X(FeatureName, MultiDrawIndirect)
#define LANGUAGE(X) X(WGSLLanguageFeatureName, ReadonlyAndReadwriteStorageTextures) X(WGSLLanguageFeatureName, Packed4x8IntegerDotProduct) X(WGSLLanguageFeatureName, UnrestrictedPointerParameters) X(WGSLLanguageFeatureName, PointerCompositeAccess) \
    X(WGSLLanguageFeatureName, UniformBufferStandardLayout) X(WGSLLanguageFeatureName, SubgroupId) X(WGSLLanguageFeatureName, TextureAndSamplerLet) X(WGSLLanguageFeatureName, SubgroupUniformity) X(WGSLLanguageFeatureName, TextureFormatsTier1) \
    X(WGSLLanguageFeatureName, LinearIndexing) X(WGSLLanguageFeatureName, ImmediateAddressSpace) X(WGSLLanguageFeatureName, BufferView) X(WGSLLanguageFeatureName, SwizzleAssignment) X(WGSLLanguageFeatureName, FragmentDepth)
#define X(kind, name) { #kind, #name, (int)WGPU##kind##_##name },
static const struct { const char *kind, *name; int value; } words[] = { WORDS(X) };
#undef X
#define LIMITS(X) X(maxTextureDimension1D) X(maxTextureDimension2D) X(maxTextureDimension3D) X(maxTextureArrayLayers) X(maxBindGroups) X(maxBindGroupsPlusVertexBuffers) X(maxBindingsPerBindGroup) X(maxDynamicUniformBuffersPerPipelineLayout) \
    X(maxDynamicStorageBuffersPerPipelineLayout) X(maxSampledTexturesPerShaderStage) X(maxSamplersPerShaderStage) X(maxStorageBuffersPerShaderStage) X(maxStorageTexturesPerShaderStage) X(maxUniformBuffersPerShaderStage) \
    X(maxUniformBufferBindingSize) X(maxStorageBufferBindingSize) X(minUniformBufferOffsetAlignment) X(minStorageBufferOffsetAlignment) X(maxVertexBuffers) X(maxBufferSize) X(maxVertexAttributes) X(maxVertexBufferArrayStride) \
    X(maxInterStageShaderVariables) X(maxColorAttachments) X(maxColorAttachmentBytesPerSample) X(maxComputeWorkgroupStorageSize) X(maxComputeInvocationsPerWorkgroup) X(maxComputeWorkgroupSizeX) X(maxComputeWorkgroupSizeY) \
    X(maxComputeWorkgroupSizeZ) X(maxComputeWorkgroupsPerDimension) X(maxImmediateSize)

/* The names of the calls in the first line, then a line of words for each kind. */
static char *gpu_lists(void) {
    static char out[16384]; size_t n = 0; const char *kind = "";
#define X(name) n += snprintf(out + n, sizeof out - n, "%s" #name, n ? " " : "");
    ORDERS(X)
#undef X
    for (size_t i = 0; i < sizeof words / sizeof *words && n < sizeof out; i++) {
        if (strcmp(kind, words[i].kind)) n += snprintf(out + n, sizeof out - n, "\n%s", kind = words[i].kind);
        n += snprintf(out + n, sizeof out - n, " %s=%d", words[i].name, words[i].value);
    }
    return out;
}

/* ---- the device ---- */
static WGPUInstance dawn; static WGPUAdapter adapter; static int gpu_gone; static char gpu_about[4096];
/* What every device gets, and the first one. On a card all pages share it. The software driver works through the queue of a device in one row, so there each page has a device of its own. */
static WGPUFeatureName can[66]; static int can_n; static WGPULimits most; static WGPUDevice first; static int each;
static __thread WGPUDevice device; static __thread WGPUQueue line_up;
static void got_adapter(WGPURequestAdapterStatus s, WGPUAdapter a, WGPUStringView m, void *to, void *x) { (void)m; (void)x; if (s == WGPURequestAdapterStatus_Success) *(WGPUAdapter *)to = a; }
static void got_device(WGPURequestDeviceStatus s, WGPUDevice d, WGPUStringView m, void *to, void *x) { (void)x; if (s == WGPURequestDeviceStatus_Success) *(WGPUDevice *)to = d; else fprintf(stderr, "WebGPU has no device: %.*s\n", (int)m.length, m.data); }
static void lost_device(WGPUDevice const *d, WGPUDeviceLostReason why, WGPUStringView m, void *x, void *y) {
    (void)d; (void)x; (void)y; if (why == WGPUDeviceLostReason_Destroyed || why == WGPUDeviceLostReason_CallbackCancelled) return;
    fprintf(stderr, "WebGPU lost its device: %.*s\n", (int)m.length, m.data); __atomic_store_n(&gpu_gone, 1, __ATOMIC_RELEASE);
}
/* The errors that no scope of the page took, one line each. */
static __thread char mistakes[4096]; static __thread size_t mistakes_n;
static void note_mistake(WGPUDevice const *d, WGPUErrorType type, WGPUStringView m, void *x, void *y) {
    (void)d; (void)x; (void)y; size_t k = m.length < 900 ? m.length : 900; if (mistakes_n + k + 3 > sizeof mistakes) return;
    mistakes[mistakes_n++] = '0' + type; for (size_t i = 0; i < k; i++) mistakes[mistakes_n++] = m.data[i] == '\n' ? ' ' : m.data[i]; mistakes[mistakes_n++] = '\n';
}
static int wait_for(WGPUFuture f) { WGPUFutureWaitInfo w = { f, 0 }; return wg.InstanceWaitAny(dawn, 1, &w, UINT64_MAX) == WGPUWaitStatus_Success; }
static WGPUStringView view_of(const char *s) { return (WGPUStringView){ s, strlen(s) }; }
static WGPUAdapter new_adapter(void) {
    WGPUAdapter a = NULL;
    wait_for(wg.InstanceRequestAdapter(dawn, &(WGPURequestAdapterOptions){ .featureLevel = WGPUFeatureLevel_Core, .powerPreference = WGPUPowerPreference_HighPerformance, .backendType = WGPUBackendType_Vulkan },
        (WGPURequestAdapterCallbackInfo){ .mode = WGPUCallbackMode_WaitAnyOnly, .callback = got_adapter, .userdata1 = &a }));
    return a;
}
/* One try, with the card or with the software driver, which are told apart by what stands in the environment. */
static int gpu_try(void) {
    static const char *const on[] = { "allow_unsafe_apis" }; WGPUInstanceFeatureName waits = WGPUInstanceFeatureName_TimedWaitAny;
    WGPUDawnTogglesDescriptor toggles = { .chain = { .sType = WGPUSType_DawnTogglesDescriptor }, .enabledToggleCount = 1, .enabledToggles = on };
    if (!(dawn = wg.CreateInstance(&(WGPUInstanceDescriptor){ .nextInChain = &toggles.chain, .requiredFeatureCount = 1, .requiredFeatures = &waits }))) return 0;
    if ((adapter = new_adapter())) return 1;
    wg.InstanceRelease(dawn); dawn = NULL;
    return 0;
}
/* An adapter gives one device and no more. */
static WGPUDevice new_device(void) {
    WGPUDevice d = NULL; WGPUAdapter a = adapter ? adapter : new_adapter(); adapter = NULL; if (!a) return NULL;
    wait_for(wg.AdapterRequestDevice(a, &(WGPUDeviceDescriptor){ .requiredFeatureCount = can_n, .requiredFeatures = can, .requiredLimits = &most, .uncapturedErrorCallbackInfo = { .callback = note_mistake },
        .deviceLostCallbackInfo = { .mode = WGPUCallbackMode_AllowSpontaneous, .callback = lost_device } }, (WGPURequestDeviceCallbackInfo){ .mode = WGPUCallbackMode_WaitAnyOnly, .callback = got_device, .userdata1 = &d }));
    wg.AdapterRelease(a); return d;
}
/* Gives the page of this thread its device. */
static int gpu_enter(void) {
    static int taken; if (device) return 1;
    device = each && __atomic_exchange_n(&taken, 1, __ATOMIC_ACQ_REL) ? new_device() : first; if (device) line_up = wg.DeviceGetQueue(device);
    return device != NULL;
}
/* Opens Dawn, on a card if there is one and the user lets it, else on the software driver. */
static void open_gpu(int wish) {
    char at[4096], driver[4096]; double t = now_ms(); void *lib = beside(at, sizeof at, "libwebgpu_dawn.so") ? dlopen(at, RTLD_NOW | RTLD_LOCAL) : NULL; if (!lib) return;
    int whole = 1;
#define X(n) whole &= (*(void **)&wg.n = dlsym(lib, "wgpu" #n)) != NULL;
#define R(n) whole &= (*(void **)&wg.n##Release = dlsym(lib, "wgpu" #n "Release")) != NULL;
    DAWN(X) KINDS(R)
#undef X
#undef R
    /* Dawn asks for libvulkan.so.1 by its name and gets the one that is here already. */
    if (!whole || !beside(at, sizeof at, "libvulkan.so.1") || !dlopen(at, RTLD_NOW | RTLD_LOCAL) || !beside(driver, sizeof driver, "vk_swiftshader_icd.json")) return;
    setenv("VK_LOADER_LAYERS_DISABLE", "~implicit~", 1); WGPUAdapterInfo who = { 0 };
    /* HyperFrames wants a card for pages with WebGPU, so there the arithmetic of the card is the right one. Shaders go to it as they are, without exact/. */
    if (wish != OFF && wish != SOFT && gpu_try()) {
        wg.AdapterGetInfo(adapter, &who); on_card = who.adapterType != WGPUAdapterType_CPU;
        if (!on_card) { wg.AdapterRelease(adapter); adapter = NULL; wg.InstanceRelease(dawn); dawn = NULL; }
    }
    if (!on_card) { setenv("VK_DRIVER_FILES", driver, 1); if (!gpu_try()) return; wg.AdapterGetInfo(adapter, &who); }
    /* Every page gets what the adapter can do, whatever it asked for. */
    char *to = gpu_about, *end = gpu_about + sizeof gpu_about; WGPUSupportedWGSLLanguageFeatures tongue = { 0 };
    to += snprintf(to, end - to, "%s\n%.*s\n%.*s\n%u %u\n", on_card ? "card" : "soft", (int)who.vendor.length, who.vendor.data, (int)who.architecture.length, who.architecture.data, who.subgroupMinSize, who.subgroupMaxSize);
    for (size_t i = 0; i < sizeof words / sizeof *words; i++) if (!strcmp(words[i].kind, "FeatureName") && wg.AdapterHasFeature(adapter, words[i].value)) { can[can_n++] = words[i].value; to += snprintf(to, end - to, "%d ", words[i].value); }
    to += snprintf(to, end - to, "\n"); wg.InstanceGetWGSLLanguageFeatures(dawn, &tongue); for (size_t i = 0; i < tongue.featureCount; i++) to += snprintf(to, end - to, "%d ", (int)tongue.features[i]);
    to += snprintf(to, end - to, "\n"); if (wg.AdapterGetLimits(adapter, &most) != WGPUStatus_Success) return;
#define X(name) to += snprintf(to, end - to, #name "=%llu ", (unsigned long long)most.name);
    LIMITS(X)
#undef X
    can[can_n++] = WGPUFeatureName_ImplicitDeviceSynchronization; if (wg.AdapterHasFeature(adapter, WGPUFeatureName_TransientAttachments)) can[can_n++] = WGPUFeatureName_TransientAttachments;
    if (!(first = new_device())) return;
    each = !on_card; snprintf(self.name, sizeof self.name, "%.*s", (int)who.device.length, who.device.data ? who.device.data : ""); self.state = on_card ? GOOD : ODD; opened = compared = now_ms() - t;
}

/* ---- the things of a page ---- */
#define X(n) A_##n,
enum { A_NOTHING, KINDS(X) };
#undef X
typedef struct { void *p; int kind; } Thing;
/* What a canvas has: the texture that the page draws on now, and the one of the last frame. */
typedef struct { uint32_t id, w, h; WGPUTextureFormat format; WGPUTexture now, shown; } Sheet; enum { WIDEST = 1 << 16 };
static __thread Thing *things; static __thread uint32_t things_n; static __thread Sheet sheets[64]; static __thread WGPUBuffer basket; static __thread uint64_t basket_n;
static void let_go(uint32_t id) {
    if (id >= things_n || !things[id].p) return;
    void *p = things[id].p; things[id].p = NULL;
#define X(n) case A_##n: wg.n##Release(p); break;
    switch (things[id].kind) { KINDS(X) }
#undef X
}
static void put(uint32_t id, int kind, void *p) {
    if (id > 1u << 24) return;
    if (id >= things_n) { uint32_t n = id * 2 + 256; Thing *t = realloc(things, n * sizeof *t); if (!t) return; memset(t + things_n, 0, (n - things_n) * sizeof *t); things = t; things_n = n; }
    let_go(id); things[id] = (Thing){ p, kind };
}
static int kind_of(uint32_t id) { return id < things_n && things[id].p ? things[id].kind : A_NOTHING; }
static void *the(int kind, uint32_t id) { return kind_of(id) == kind ? things[id].p : NULL; }
#define THE(T, id) ((WGPU##T)the(A_##T, id))
static Sheet *sheet_of(uint32_t id) { Sheet *free = NULL; for (int i = 0; i < 64; i++) { if (sheets[i].id == id) return &sheets[i]; if (!sheets[i].id && !free) free = &sheets[i]; } if (free) free->id = id; return free; }
static void drop_sheet(Sheet *s) { for (int i = 0; i < 2; i++) { WGPUTexture *t = i ? &s->shown : &s->now; if (*t) { wg.TextureDestroy(*t); wg.TextureRelease(*t); *t = NULL; } } s->id = 0; }
/* Everything of the page whose thread this is. */
static void gpu_drop(void) {
    for (uint32_t i = 0; i < things_n; i++) let_go(i);
    for (int i = 0; i < 64; i++) if (sheets[i].id) drop_sheet(&sheets[i]);
    free(things); things = NULL; things_n = 0; if (basket) { wg.BufferDestroy(basket); wg.BufferRelease(basket); basket = NULL; basket_n = 0; }
}
static void gpu_leave(void) { gpu_drop(); if (line_up) wg.QueueRelease(line_up); if (device && each) { wg.DeviceDestroy(device); wg.DeviceRelease(device); } line_up = NULL; device = NULL; }

/* ---- the calls ---- */
/* What is left of the call that is read now. Whoever asks for more than there is gets zeros. */
static __thread const int32_t *rest, *rest_end; static __thread char *pool; static __thread size_t pool_at; static __thread int asked; enum { POOL = 4 << 20 };
static const int32_t *next(size_t n) { static const int32_t none[64]; if ((size_t)(rest_end - rest) < n) { rest = rest_end; return none; } const int32_t *p = rest; rest += n; return p; }
static const uint8_t *next_bytes(size_t *n) { size_t have = (rest_end - rest) * 4; if (*n > have) *n = have; const uint8_t *p = (const uint8_t *)rest; rest += (*n + 3) / 4; return p; }
/* A length of -1 stands for a text that the page left out. */
static WGPUStringView next_text(void) { int32_t n = next(1)[0]; if (n < 0) return (WGPUStringView){ NULL, WGPU_STRLEN }; size_t k = n; const uint8_t *p = next_bytes(&k); return (WGPUStringView){ (const char *)p, k }; }
/* Room for `*n` parts of a description, until the call is over. A list that does not fit counts as empty. */
static void *many(size_t *n, size_t size) { size_t left = POOL - pool_at; if (*n >= left / size || *n * size + 16 > left) *n = 0; char *p = pool + pool_at; size_t all = (*n * size + 15) & ~(size_t)15; memset(p, 0, all); pool_at += all; return p; }
static float real(int32_t i) { float f; memcpy(&f, &i, 4); return f; }
static double wide(const int32_t *a) { double d; memcpy(&d, a, 8); return d; }
/* Sizes come as wide numbers. One below zero stands for all there is. */
static uint64_t big(const int32_t *a) { double d = wide(a); return d >= 0 ? (uint64_t)d : UINT64_MAX; }

static void got_error(WGPUPopErrorScopeStatus s, WGPUErrorType type, WGPUStringView m, void *a, void *b) {
    (void)a; (void)b; int bad = s == WGPUPopErrorScopeStatus_Success && type != WGPUErrorType_NoError; size_t n = bad ? m.length : 0; if (!bad && s == WGPUPopErrorScopeStatus_Success && reply_len) return;
    char *to = answer(4 + n); *(int32_t *)to = s != WGPUPopErrorScopeStatus_Success ? -1 : bad ? (int)type : 0; if (n) memcpy(to + 4, m.data, n);
}
static void pop_error(void) { wait_for(wg.DevicePopErrorScope(device, (WGPUPopErrorScopeCallbackInfo){ .mode = WGPUCallbackMode_WaitAnyOnly, .callback = got_error })); }
static void got_messages(WGPUCompilationInfoRequestStatus s, WGPUCompilationInfo const *info, void *a, void *b) {
    (void)a; (void)b; char *out = NULL; size_t n = 0; FILE *f = open_memstream(&out, &n);
    for (size_t i = 0; s == WGPUCompilationInfoRequestStatus_Success && i < info->messageCount; i++) {
        const WGPUCompilationMessage *m = &info->messages[i];
        fprintf(f, "%d %llu %llu %llu %llu ", (int)m->type, (unsigned long long)m->lineNum, (unsigned long long)m->linePos, (unsigned long long)m->offset, (unsigned long long)m->length);
        for (size_t k = 0; k < m->message.length; k++) fputc(m->message.data[k] == '\n' ? ' ' : m->message.data[k], f);
        fputc('\n', f);
    }
    fclose(f); memcpy(answer(n), out, n); free(out);
}
static void mapped(WGPUMapAsyncStatus s, WGPUStringView m, void *to, void *x) { (void)m; (void)x; *(int *)to = s == WGPUMapAsyncStatus_Success; }
/* Waits until the card has done all that it was told about a buffer. */
static int map(WGPUBuffer b, WGPUMapMode mode, uint64_t from, uint64_t n) {
    int good = 0; wait_for(wg.BufferMapAsync(b, mode, from, n, (WGPUBufferMapCallbackInfo){ .mode = WGPUCallbackMode_WaitAnyOnly, .callback = mapped, .userdata1 = &good })); return good;
}
/* A texture with the pixels of a picture, for the calls that take them from somewhere else than a buffer. */
static WGPUTexture texture_from(const uint8_t *px, uint32_t w, uint32_t h) {
    WGPUTexture t = wg.DeviceCreateTexture(device, &(WGPUTextureDescriptor){ .usage = WGPUTextureUsage_CopyDst | WGPUTextureUsage_CopySrc | WGPUTextureUsage_TextureBinding | WGPUTextureUsage_RenderAttachment, .dimension = WGPUTextureDimension_2D,
        .size = { w, h, 1 }, .format = WGPUTextureFormat_RGBA8Unorm, .mipLevelCount = 1, .sampleCount = 1 });
    wg.QueueWriteTexture(line_up, &(WGPUTexelCopyTextureInfo){ .texture = t, .aspect = WGPUTextureAspect_All }, px, (size_t)w * h * 4, &(WGPUTexelCopyBufferLayout){ .bytesPerRow = w * 4, .rowsPerImage = h }, &(WGPUExtent3D){ w, h, 1 });
    return t;
}
static WGPUConstantEntry *constants(size_t *n) { WGPUConstantEntry *c = many(n, sizeof *c); for (size_t i = 0; i < *n; i++) { c[i].key = next_text(); c[i].value = wide(next(2)); } return c; }
static void compute_pipeline(void) {
    const int32_t *a = next(5); uint32_t id = a[0]; int asks = a[2]; size_t n = a[4];
    WGPUComputePipelineDescriptor d = { .layout = THE(PipelineLayout, a[1]), .compute = { .module = THE(ShaderModule, a[3]), .entryPoint = next_text() } }; d.compute.constants = constants(&n); d.compute.constantCount = n;
    if (!d.compute.module) return;
    if (asks) { wg.DevicePushErrorScope(device, WGPUErrorFilter_Internal); wg.DevicePushErrorScope(device, WGPUErrorFilter_Validation); }
    put(id, A_ComputePipeline, wg.DeviceCreateComputePipeline(device, &d)); if (asks) { pop_error(); pop_error(); }
}
static void render_pipeline(void) {
    const int32_t *a = next(16); uint32_t id = a[0]; int asks = a[2]; size_t buffers = a[4], n = a[5]; WGPUDepthStencilState depth = { 0 }; WGPUFragmentState fragment = { 0 };
    WGPURenderPipelineDescriptor d = { .layout = THE(PipelineLayout, a[1]), .vertex = { .module = THE(ShaderModule, a[3]) }, .primitive = { .topology = a[6], .stripIndexFormat = a[7], .frontFace = a[8], .cullMode = a[9], .unclippedDepth = a[10] },
        .multisample = { .count = a[11], .mask = a[12], .alphaToCoverageEnabled = a[13] } };
    d.vertex.entryPoint = next_text(); d.vertex.constants = constants(&n); d.vertex.constantCount = n;
    WGPUVertexBufferLayout *b = many(&buffers, sizeof *b); d.vertex.buffers = b; d.vertex.bufferCount = buffers;
    for (size_t i = 0; i < buffers; i++) {
        const int32_t *v = next(4); size_t k = v[3]; WGPUVertexAttribute *w = many(&k, sizeof *w); b[i] = (WGPUVertexBufferLayout){ .stepMode = v[0], .arrayStride = big(v + 1), .attributeCount = k, .attributes = w };
        for (size_t j = 0; j < k; j++) { const int32_t *q = next(4); w[j] = (WGPUVertexAttribute){ .format = q[0], .offset = big(q + 1), .shaderLocation = q[3] }; }
    }
    if (a[14]) {
        const int32_t *s = next(16); d.depthStencil = &depth;
        depth = (WGPUDepthStencilState){ .format = s[0], .depthWriteEnabled = s[1], .depthCompare = s[2], .stencilFront = { s[3], s[4], s[5], s[6] }, .stencilBack = { s[7], s[8], s[9], s[10] }, .stencilReadMask = s[11], .stencilWriteMask = s[12],
            .depthBias = s[13], .depthBiasSlopeScale = real(s[14]), .depthBiasClamp = real(s[15]) };
    }
    if (a[15]) {
        const int32_t *s = next(3); size_t targets = s[1]; n = s[2]; d.fragment = &fragment; fragment.module = THE(ShaderModule, s[0]); if (!fragment.module) return;
        fragment.entryPoint = next_text(); fragment.constants = constants(&n); fragment.constantCount = n;
        WGPUColorTargetState *t = many(&targets, sizeof *t); WGPUBlendState *blend = many(&targets, sizeof *blend); fragment.targets = t; fragment.targetCount = targets;
        for (size_t i = 0; i < targets; i++) {
            const int32_t *q = next(9); blend[i] = (WGPUBlendState){ { q[3], q[4], q[5] }, { q[6], q[7], q[8] } }; t[i] = (WGPUColorTargetState){ .format = q[0], .writeMask = (uint32_t)q[1], .blend = q[2] ? &blend[i] : NULL };
        }
    }
    if (!d.vertex.module) return;
    if (asks) { wg.DevicePushErrorScope(device, WGPUErrorFilter_Internal); wg.DevicePushErrorScope(device, WGPUErrorFilter_Validation); }
    put(id, A_RenderPipeline, wg.DeviceCreateRenderPipeline(device, &d)); if (asks) { pop_error(); pop_error(); }
}
static void bind_layout(void) {
    const int32_t *a = next(2); size_t n = a[1]; WGPUBindGroupLayoutEntry *e = many(&n, sizeof *e); WGPUExternalTextureBindingLayout outside = { .chain = { .sType = WGPUSType_ExternalTextureBindingLayout } };
    for (size_t i = 0; i < n; i++) {
        const int32_t *q = next(7); e[i].binding = q[0]; e[i].visibility = (uint32_t)q[1];
        switch (q[2]) {
        case 1: e[i].buffer = (WGPUBufferBindingLayout){ .type = q[3], .hasDynamicOffset = q[4], .minBindingSize = big(q + 5) }; break;
        case 2: e[i].sampler.type = q[3]; break;
        case 3: e[i].texture = (WGPUTextureBindingLayout){ .sampleType = q[3], .viewDimension = q[4], .multisampled = q[5] }; break;
        case 4: e[i].storageTexture = (WGPUStorageTextureBindingLayout){ .access = q[3], .format = q[4], .viewDimension = q[5] }; break;
        case 5: e[i].nextInChain = &outside.chain; break;
        }
    }
    put(a[0], A_BindGroupLayout, wg.DeviceCreateBindGroupLayout(device, &(WGPUBindGroupLayoutDescriptor){ .entryCount = n, .entries = e }));
}
static void bind_group(void) {
    const int32_t *a = next(3); size_t n = a[2]; WGPUBindGroupEntry *e = many(&n, sizeof *e); WGPUExternalTextureBindingEntry *outside = many(&n, sizeof *outside); WGPUBindGroupLayout layout = THE(BindGroupLayout, a[1]); if (!layout) return;
    for (size_t i = 0; i < n; i++) {
        const int32_t *q = next(7); e[i] = (WGPUBindGroupEntry){ .binding = q[0], .size = WGPU_WHOLE_SIZE };
        switch (q[1]) {
        case 1: e[i].buffer = THE(Buffer, q[2]); e[i].offset = big(q + 3); e[i].size = big(q + 5); break;
        case 2: e[i].sampler = THE(Sampler, q[2]); break;
        case 3: e[i].textureView = THE(TextureView, q[2]); break;
        case 5: outside[i] = (WGPUExternalTextureBindingEntry){ .chain = { .sType = WGPUSType_ExternalTextureBindingEntry }, .externalTexture = THE(ExternalTexture, q[2]) }; if (outside[i].externalTexture) e[i].nextInChain = &outside[i].chain; break;
        }
    }
    put(a[0], A_BindGroup, wg.DeviceCreateBindGroup(device, &(WGPUBindGroupDescriptor){ .layout = layout, .entryCount = n, .entries = e }));
}
static void render_pass(void) {
    const int32_t *a = next(10); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); if (!e) return;
    size_t n = a[2]; WGPURenderPassColorAttachment *c = many(&n, sizeof *c); WGPURenderPassDepthStencilAttachment depth = { 0 }; WGPUPassTimestampWrites when = { .querySet = THE(QuerySet, a[5]), .beginningOfPassWriteIndex = a[6], .endOfPassWriteIndex = a[7] };
    WGPURenderPassMaxDrawCount most = { .chain = { .sType = WGPUSType_RenderPassMaxDrawCount }, .maxDrawCount = big(a + 8) };
    for (size_t i = 0; i < n; i++) {
        const int32_t *q = next(13);
        c[i] = (WGPURenderPassColorAttachment){ .view = THE(TextureView, q[0]), .depthSlice = q[1], .resolveTarget = THE(TextureView, q[2]), .loadOp = q[3], .storeOp = q[4], .clearValue = { wide(q + 5), wide(q + 7), wide(q + 9), wide(q + 11) } };
    }
    if (a[3]) {
        const int32_t *q = next(9); depth = (WGPURenderPassDepthStencilAttachment){ .view = THE(TextureView, q[0]), .depthLoadOp = q[1], .depthStoreOp = q[2], .depthClearValue = real(q[3]), .depthReadOnly = q[4], .stencilLoadOp = q[5], .stencilStoreOp = q[6],
            .stencilClearValue = q[7], .stencilReadOnly = q[8] };
        if (!depth.view) return;
    }
    put(a[1], A_RenderPassEncoder, wg.CommandEncoderBeginRenderPass(e, &(WGPURenderPassDescriptor){ .nextInChain = &most.chain, .colorAttachmentCount = n, .colorAttachments = c, .depthStencilAttachment = a[3] ? &depth : NULL,
        .occlusionQuerySet = THE(QuerySet, a[4]), .timestampWrites = when.querySet ? &when : NULL }));
}
/* A place in a texture, 6 numbers: which one, its level, x, y and z, and the aspect. */
static WGPUTexelCopyTextureInfo spot(const int32_t *a) { return (WGPUTexelCopyTextureInfo){ .texture = THE(Texture, a[0]), .mipLevel = a[1], .origin = { a[2], a[3], a[4] }, .aspect = a[5] }; }
/* A place in a buffer, 5 numbers: which one, where it begins, bytes in a row and rows in a picture. */
static WGPUTexelCopyBufferInfo shelf_of(const int32_t *a) { return (WGPUTexelCopyBufferInfo){ .buffer = THE(Buffer, a[0]), .layout = { .offset = big(a + 1), .bytesPerRow = a[3], .rowsPerImage = a[4] } }; }
static WGPUExtent3D extent(const int32_t *a) { return (WGPUExtent3D){ a[0], a[1], a[2] }; }
/* The same call for a render pass, a bundle and, with BOTH, a compute pass. */
#define PASS(name, ...) do { if (kind == A_RenderPassEncoder) wg.RenderPassEncoder##name(p, ##__VA_ARGS__); else if (kind == A_RenderBundleEncoder) wg.RenderBundleEncoder##name(p, ##__VA_ARGS__); } while (0)
#define BOTH(name, ...) do { if (kind == A_ComputePassEncoder) wg.ComputePassEncoder##name(p, ##__VA_ARGS__); else PASS(name, ##__VA_ARGS__); } while (0)

/* Says one call to Dawn. `px` is the picture that came with it. */
static void gpu_call(int op, const uint8_t *px, uint32_t pw, uint32_t ph) {
    const int32_t *a;
    switch (op) {
    case W_about: text(gpu_about); break;
    case W_free: while (rest < rest_end) let_go(next(1)[0]); break;
    case W_destroy: {
        uint32_t id = next(1)[0]; WGPUBuffer b = THE(Buffer, id); WGPUTexture t = THE(Texture, id); WGPUQuerySet q = THE(QuerySet, id);
        if (b) wg.BufferDestroy(b);
        if (t) wg.TextureDestroy(t);
        if (q) wg.QuerySetDestroy(q);
        break;
    }
    case W_buffer: a = next(5); put(a[0], A_Buffer, wg.DeviceCreateBuffer(device, &(WGPUBufferDescriptor){ .size = big(a + 1), .usage = (uint32_t)a[3], .mappedAtCreation = a[4] })); break;
    case W_texture: {
        a = next(11); size_t n = a[10]; WGPUTextureFormat *f = many(&n, sizeof *f); for (size_t i = 0; i < n; i++) f[i] = next(1)[0];
        WGPUTextureBindingViewDimension seen = { .chain = { .sType = WGPUSType_TextureBindingViewDimension }, .textureBindingViewDimension = a[9] };
        put(a[0], A_Texture, wg.DeviceCreateTexture(device, &(WGPUTextureDescriptor){ .nextInChain = a[9] ? &seen.chain : NULL, .size = extent(a + 1), .mipLevelCount = a[4], .sampleCount = a[5], .dimension = a[6], .format = a[7], .usage = (uint32_t)a[8],
            .viewFormatCount = n, .viewFormats = f }));
        break;
    }
    case W_view: {
        a = next(14); WGPUTexture t = THE(Texture, a[1]); if (!t) break;
        WGPUTextureComponentSwizzleDescriptor mixed = { .chain = { .sType = WGPUSType_TextureComponentSwizzleDescriptor }, .swizzle = { a[10], a[11], a[12], a[13] } };
        put(a[0], A_TextureView, wg.TextureCreateView(t, &(WGPUTextureViewDescriptor){ .nextInChain = a[10] ? &mixed.chain : NULL, .format = a[2], .dimension = a[3], .baseMipLevel = a[4], .mipLevelCount = a[5], .baseArrayLayer = a[6], .arrayLayerCount = a[7],
            .aspect = a[8], .usage = (uint32_t)a[9] }));
        break;
    }
    case W_sampler: a = next(11); put(a[0], A_Sampler, wg.DeviceCreateSampler(device, &(WGPUSamplerDescriptor){ .addressModeU = a[1], .addressModeV = a[2], .addressModeW = a[3], .magFilter = a[4], .minFilter = a[5], .mipmapFilter = a[6],
        .lodMinClamp = real(a[7]), .lodMaxClamp = real(a[8]), .compare = a[9], .maxAnisotropy = a[10] })); break;
    case W_layout: bind_layout(); break;
    case W_group: bind_group(); break;
    case W_plan: {
        a = next(3); size_t n = a[2]; WGPUBindGroupLayout *l = many(&n, sizeof *l); for (size_t i = 0; i < n; i++) l[i] = THE(BindGroupLayout, next(1)[0]);
        put(a[0], A_PipelineLayout, wg.DeviceCreatePipelineLayout(device, &(WGPUPipelineLayoutDescriptor){ .bindGroupLayoutCount = n, .bindGroupLayouts = l, .immediateSize = a[1] })); break;
    }
    case W_shader: { a = next(1); WGPUShaderSourceWGSL code = { .chain = { .sType = WGPUSType_ShaderSourceWGSL }, .code = next_text() }; put(a[0], A_ShaderModule, wg.DeviceCreateShaderModule(device, &(WGPUShaderModuleDescriptor){ .nextInChain = &code.chain })); break; }
    case W_messages: { WGPUShaderModule m = THE(ShaderModule, next(1)[0]); if (m && asked) wait_for(wg.ShaderModuleGetCompilationInfo(m, (WGPUCompilationInfoCallbackInfo){ .mode = WGPUCallbackMode_WaitAnyOnly, .callback = got_messages })); break; }
    case W_compute: compute_pipeline(); break;
    case W_render: render_pipeline(); break;
    case W_layoutOf: {
        a = next(3); WGPUComputePipeline c = THE(ComputePipeline, a[1]); WGPURenderPipeline r = THE(RenderPipeline, a[1]);
        if (c || r) put(a[0], A_BindGroupLayout, c ? wg.ComputePipelineGetBindGroupLayout(c, a[2]) : wg.RenderPipelineGetBindGroupLayout(r, a[2]));
        break;
    }
    case W_queries: a = next(3); put(a[0], A_QuerySet, wg.DeviceCreateQuerySet(device, &(WGPUQuerySetDescriptor){ .type = a[1], .count = a[2] })); break;
    case W_external: {
        /* A picture of a video, which is red, green and blue already. The curves say that light goes out as it came in. */
        a = next(1); static const float same[9] = { 1, 0, 0, 0, 1, 0, 0, 0, 1 }, straight[7] = { 1, 1, 0, 1, 0, 0, 0 }, yuv[12] = { 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0 }; if (!px) break;
        WGPUTexture t = texture_from(px, pw, ph); WGPUTextureView v = wg.TextureCreateView(t, NULL);
        put(a[0], A_ExternalTexture, wg.DeviceCreateExternalTexture(device, &(WGPUExternalTextureDescriptor){ .plane0 = v, .cropSize = { pw, ph }, .apparentSize = { pw, ph }, .doYuvToRgbConversionOnly = 1, .yuvToRgbConversionMatrix = yuv,
            .srcTransferFunctionParameters = straight, .dstTransferFunctionParameters = straight, .gamutConversionMatrix = same, .rotation = WGPUExternalTextureRotation_Rotate0Degrees }));
        wg.TextureViewRelease(v); wg.TextureRelease(t); break;
    }
    case W_encoder: put(next(1)[0], A_CommandEncoder, wg.DeviceCreateCommandEncoder(device, NULL)); break;
    case W_bundler: {
        a = next(6); size_t n = a[5]; WGPUTextureFormat *f = many(&n, sizeof *f); for (size_t i = 0; i < n; i++) f[i] = next(1)[0];
        put(a[0], A_RenderBundleEncoder, wg.DeviceCreateRenderBundleEncoder(device, &(WGPURenderBundleEncoderDescriptor){ .colorFormatCount = n, .colorFormats = f, .depthStencilFormat = a[1], .sampleCount = a[2], .depthReadOnly = a[3], .stencilReadOnly = a[4] })); break;
    }
    case W_push: wg.DevicePushErrorScope(device, next(1)[0]); break;
    case W_pop: pop_error(); break;
    case W_wrong: memcpy(answer(mistakes_n), mistakes, mistakes_n); mistakes_n = 0; break;
    case W_write: { a = next(4); WGPUBuffer b = THE(Buffer, a[0]); size_t n = (uint32_t)a[3]; const uint8_t *p = next_bytes(&n); if (b) wg.QueueWriteBuffer(line_up, b, big(a + 1), p, n); break; }
    case W_fill: {
        /* What a page wrote into the memory of a mapped buffer. Without bytes it only lets go of one that it had from the start. */
        a = next(4); WGPUBuffer b = THE(Buffer, a[0]); size_t n = (uint32_t)a[3]; const uint8_t *p = next_bytes(&n); if (!b) break;
        int last = !n; if (n && wg.BufferGetMapState(b) != WGPUBufferMapState_Mapped) last = map(b, WGPUMapMode_Write, big(a + 1), n);
        void *to = n ? wg.BufferGetMappedRange(b, big(a + 1), n) : NULL; if (to) memcpy(to, p, n);
        if (last) wg.BufferUnmap(b);
        break;
    }
    case W_read: {
        a = next(5); WGPUBuffer b = THE(Buffer, a[0]); uint64_t from = big(a + 1), n = big(a + 3); if (!b || !asked || n > 1u << 31 || !map(b, WGPUMapMode_Read, from, n)) break;
        const void *p = wg.BufferGetConstMappedRange(b, from, n); if (p && n) memcpy(answer(n), p, n);
        wg.BufferUnmap(b); break;
    }
    case W_upload: {
        a = next(12); WGPUTexelCopyTextureInfo to = spot(a); WGPUExtent3D n = extent(a + 8); size_t k = (uint32_t)a[11]; const uint8_t *p = next_bytes(&k);
        if (to.texture) wg.QueueWriteTexture(line_up, &to, p, k, &(WGPUTexelCopyBufferLayout){ .bytesPerRow = a[6], .rowsPerImage = a[7] }, &n);
        break;
    }
    case W_picture: {
        a = next(15); WGPUTexelCopyTextureInfo to = spot(a); size_t k = (uint32_t)a[14]; const uint8_t *own = next_bytes(&k); int bare = a[12] > 0 && a[13] > 0 && k / 4 / a[12] >= (size_t)a[13]; if (bare) { px = own; pw = a[12]; ph = a[13]; }
        if (!to.texture || !px || !pw || !ph) break;
        WGPUTexture t = texture_from(px, pw, ph);
        wg.QueueCopyTextureForBrowser(line_up, &(WGPUTexelCopyTextureInfo){ .texture = t, .origin = { a[8], a[9], 0 }, .aspect = WGPUTextureAspect_All }, &to, &(WGPUExtent3D){ a[6], a[7], 1 },
            &(WGPUCopyTextureForBrowserOptions){ .flipY = a[10], .srcAlphaMode = bare ? WGPUAlphaMode_Unpremultiplied : WGPUAlphaMode_Premultiplied, .dstAlphaMode = a[11] ? WGPUAlphaMode_Premultiplied : WGPUAlphaMode_Unpremultiplied });
        wg.TextureRelease(t); break;
    }
    case W_submit: {
        size_t n = rest_end - rest, k = 0; WGPUCommandBuffer *c = many(&n, sizeof *c); const int32_t *ids = rest; for (size_t i = 0; i < n; i++) if ((c[k] = THE(CommandBuffer, ids[i]))) k++;
        wg.QueueSubmit(line_up, k, c); for (size_t i = 0; i < n; i++) let_go(ids[i]);
        break;
    }
    case W_now: {
        a = next(7); size_t n = a[6]; WGPUTextureFormat *f = many(&n, sizeof *f); for (size_t i = 0; i < n; i++) f[i] = next(1)[0];
        Sheet *s = (uint32_t)a[2] <= WIDEST && (uint32_t)a[3] <= WIDEST ? sheet_of(a[1]) : NULL; if (!s) break;
        if (s->now) { wg.TextureDestroy(s->now); wg.TextureRelease(s->now); }
        s->w = a[2]; s->h = a[3]; s->format = a[4];
        s->now = wg.DeviceCreateTexture(device, &(WGPUTextureDescriptor){ .size = { s->w, s->h, 1 }, .mipLevelCount = 1, .sampleCount = 1, .dimension = WGPUTextureDimension_2D, .format = s->format, .usage = (uint32_t)a[5] | WGPUTextureUsage_CopySrc, .viewFormatCount = n, .viewFormats = f });
        wg.TextureAddRef(s->now); put(a[0], A_Texture, s->now); break;
    }
    case W_done: { Sheet *s = sheet_of(next(1)[0]); if (!s || !s->now) break; if (s->shown) { wg.TextureDestroy(s->shown); wg.TextureRelease(s->shown); } s->shown = s->now; s->now = NULL; break; }
    case W_close: { uint32_t id = next(1)[0]; for (int i = 0; i < 64; i++) if (sheets[i].id == id) drop_sheet(&sheets[i]); break; }
    case W_renderPass: render_pass(); break;
    case W_computePass: {
        a = next(5); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); if (!e) break;
        WGPUPassTimestampWrites when = { .querySet = THE(QuerySet, a[2]), .beginningOfPassWriteIndex = a[3], .endOfPassWriteIndex = a[4] };
        put(a[1], A_ComputePassEncoder, wg.CommandEncoderBeginComputePass(e, &(WGPUComputePassDescriptor){ .timestampWrites = when.querySet ? &when : NULL })); break;
    }
    case W_copyBuffer: { a = next(9); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPUBuffer from = THE(Buffer, a[1]), to = THE(Buffer, a[4]); if (e && from && to) wg.CommandEncoderCopyBufferToBuffer(e, from, big(a + 2), to, big(a + 5), big(a + 7)); break; }
    case W_toTexture: { a = next(15); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPUTexelCopyBufferInfo from = shelf_of(a + 1); WGPUTexelCopyTextureInfo to = spot(a + 6); WGPUExtent3D n = extent(a + 12); if (e && from.buffer && to.texture) wg.CommandEncoderCopyBufferToTexture(e, &from, &to, &n); break; }
    case W_toBuffer: { a = next(15); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPUTexelCopyBufferInfo to = shelf_of(a + 1); WGPUTexelCopyTextureInfo from = spot(a + 6); WGPUExtent3D n = extent(a + 12); if (e && to.buffer && from.texture) wg.CommandEncoderCopyTextureToBuffer(e, &from, &to, &n); break; }
    case W_copyTexture: { a = next(16); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPUTexelCopyTextureInfo from = spot(a + 1), to = spot(a + 7); WGPUExtent3D n = extent(a + 13); if (e && from.texture && to.texture) wg.CommandEncoderCopyTextureToTexture(e, &from, &to, &n); break; }
    case W_clear: { a = next(6); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPUBuffer b = THE(Buffer, a[1]); if (e && b) wg.CommandEncoderClearBuffer(e, b, big(a + 2), big(a + 4)); break; }
    case W_resolve: { a = next(7); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPUQuerySet q = THE(QuerySet, a[1]); WGPUBuffer b = THE(Buffer, a[4]); if (e && q && b) wg.CommandEncoderResolveQuerySet(e, q, a[2], a[3], b, big(a + 5)); break; }
    case W_finish: {
        a = next(2); WGPUCommandEncoder e = THE(CommandEncoder, a[0]); WGPURenderBundleEncoder b = THE(RenderBundleEncoder, a[0]);
        if (e) put(a[1], A_CommandBuffer, wg.CommandEncoderFinish(e, NULL)); else if (b) put(a[1], A_RenderBundle, wg.RenderBundleEncoderFinish(b, NULL));
        let_go(a[0]); break;
    }
    default: {
        /* The rest is for something that is being written: a pass, a bundle or a list of commands. */
        uint32_t id = next(1)[0]; int kind = kind_of(id); void *p = kind ? things[id].p : NULL; WGPUBuffer b; if (!p) break;
        switch (op) {
        case W_end: if (kind == A_RenderPassEncoder) wg.RenderPassEncoderEnd(p); else if (kind == A_ComputePassEncoder) wg.ComputePassEncoderEnd(p); break;
        case W_stamp: { a = next(2); WGPUQuerySet q = THE(QuerySet, a[0]); if (!q) break; if (kind == A_CommandEncoder) wg.CommandEncoderWriteTimestamp(p, q, a[1]); else if (kind == A_RenderPassEncoder) wg.RenderPassEncoderWriteTimestamp(p, q, a[1]); else if (kind == A_ComputePassEncoder) wg.ComputePassEncoderWriteTimestamp(p, q, a[1]); break; }
        case W_pipeline: a = next(1); if (kind == A_ComputePassEncoder) { if (THE(ComputePipeline, a[0])) wg.ComputePassEncoderSetPipeline(p, THE(ComputePipeline, a[0])); } else if (THE(RenderPipeline, a[0])) PASS(SetPipeline, THE(RenderPipeline, a[0])); break;
        case W_bind: { a = next(2); size_t n = rest_end - rest; const uint32_t *moves = (const uint32_t *)rest; WGPUBindGroup g = THE(BindGroup, a[1]); BOTH(SetBindGroup, a[0], g, n, moves); break; }
        case W_vertices: a = next(6); b = THE(Buffer, a[1]); PASS(SetVertexBuffer, a[0], b, big(a + 2), big(a + 4)); break;
        case W_indices: a = next(6); if ((b = THE(Buffer, a[0]))) PASS(SetIndexBuffer, b, a[1], big(a + 2), big(a + 4)); break;
        case W_draw: a = next(4); PASS(Draw, a[0], a[1], a[2], a[3]); break;
        case W_drawIndexed: a = next(5); PASS(DrawIndexed, a[0], a[1], a[2], a[3], a[4]); break;
        case W_drawFrom: a = next(4); if (!(b = THE(Buffer, a[0]))) break; if (a[3]) PASS(DrawIndexedIndirect, b, big(a + 1)); else PASS(DrawIndirect, b, big(a + 1)); break;
        case W_drawMany: a = next(8); if (!(b = THE(Buffer, a[0])) || kind != A_RenderPassEncoder) break; (a[3] ? wg.RenderPassEncoderMultiDrawIndexedIndirect : wg.RenderPassEncoderMultiDrawIndirect)(p, b, big(a + 1), a[4], THE(Buffer, a[5]), big(a + 6)); break;
        case W_bundles: { size_t n = rest_end - rest, k = 0; WGPURenderBundle *l = many(&n, sizeof *l); for (size_t i = 0; i < n; i++) if ((l[k] = THE(RenderBundle, rest[i]))) k++; if (kind == A_RenderPassEncoder) wg.RenderPassEncoderExecuteBundles(p, k, l); break; }
        case W_viewport: a = next(6); if (kind == A_RenderPassEncoder) wg.RenderPassEncoderSetViewport(p, real(a[0]), real(a[1]), real(a[2]), real(a[3]), real(a[4]), real(a[5])); break;
        case W_scissor: a = next(4); if (kind == A_RenderPassEncoder) wg.RenderPassEncoderSetScissorRect(p, a[0], a[1], a[2], a[3]); break;
        case W_blend: a = next(8); if (kind == A_RenderPassEncoder) wg.RenderPassEncoderSetBlendConstant(p, &(WGPUColor){ wide(a), wide(a + 2), wide(a + 4), wide(a + 6) }); break;
        case W_stencil: a = next(1); if (kind == A_RenderPassEncoder) wg.RenderPassEncoderSetStencilReference(p, a[0]); break;
        case W_query: a = next(1); if (kind == A_RenderPassEncoder) wg.RenderPassEncoderBeginOcclusionQuery(p, a[0]); break;
        case W_queryEnd: if (kind == A_RenderPassEncoder) wg.RenderPassEncoderEndOcclusionQuery(p); break;
        case W_dispatch: a = next(3); if (kind == A_ComputePassEncoder) wg.ComputePassEncoderDispatchWorkgroups(p, a[0], a[1], a[2]); break;
        case W_dispatchFrom: a = next(3); if (kind == A_ComputePassEncoder && (b = THE(Buffer, a[0]))) wg.ComputePassEncoderDispatchWorkgroupsIndirect(p, b, big(a + 1)); break;
        case W_immediates: { a = next(2); size_t n = (uint32_t)a[1]; const uint8_t *q = next_bytes(&n); BOTH(SetImmediates, a[0], q, n); break; }
        }
    } }
}
/* Goes through a list of calls. Gives how many bytes the last one answers with. A copy that catches up (not `live`) asks nothing. */
static uint64_t gpu_run(const uint8_t *calls, size_t n, const uint8_t *px, size_t px_n, int32_t pw, int32_t ph, int live) {
    if (!pool && (pool = mmap(NULL, POOL, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0)) == MAP_FAILED) { pool = NULL; return 0; }
    if (px_n < (size_t)pw * ph * 4) px = NULL;
    reply_len = 0; asked = live;
    for (const int32_t *p = (const int32_t *)calls, *end = p + n / 4; p + 2 <= end && p[1] >= 0 && p[1] <= end - p - 2; p += 2 + p[1]) { rest = p + 2; rest_end = rest + p[1]; pool_at = 0; gpu_call(p[0], px, pw, ph); }
    return reply_len;
}
static float from_half(uint16_t h) {
    uint32_t e = h >> 10 & 31, m = h & 1023; float f = e == 31 ? (m ? 0 : 65536.f) : e ? ldexpf(1024 + m, (int)e - 25) : ldexpf(m, -24); return h >> 15 ? -f : f;
}
/* The pixels of a canvas, red, green, blue, alpha. 0 when nothing was drawn on it, 2 when there is something to say about mistakes. */
static int32_t gpu_show(uint32_t id, uint8_t *out, size_t room, int opaque) {
    Sheet *s = NULL; for (int i = 0; i < 64; i++) if (sheets[i].id == id) s = &sheets[i];
    WGPUTexture t = s ? s->now ? s->now : s->shown : NULL; if (!t || room < (size_t)s->w * s->h * 4) return 0;
    uint32_t size = s->format == WGPUTextureFormat_RGBA16Float ? 8 : 4, row = (s->w * size + 255) & ~255u; uint64_t n = (uint64_t)row * s->h;
    if (n > basket_n) {
        if (basket) { wg.BufferDestroy(basket); wg.BufferRelease(basket); }
        basket = wg.DeviceCreateBuffer(device, &(WGPUBufferDescriptor){ .size = n, .usage = WGPUBufferUsage_MapRead | WGPUBufferUsage_CopyDst }); basket_n = n;
    }
    WGPUCommandEncoder e = wg.DeviceCreateCommandEncoder(device, NULL);
    wg.CommandEncoderCopyTextureToBuffer(e, &(WGPUTexelCopyTextureInfo){ .texture = t, .aspect = WGPUTextureAspect_All }, &(WGPUTexelCopyBufferInfo){ .buffer = basket, .layout = { .bytesPerRow = row, .rowsPerImage = s->h } }, &(WGPUExtent3D){ s->w, s->h, 1 });
    WGPUCommandBuffer c = wg.CommandEncoderFinish(e, NULL); wg.QueueSubmit(line_up, 1, &c); wg.CommandBufferRelease(c); wg.CommandEncoderRelease(e);
    const uint8_t *from = map(basket, WGPUMapMode_Read, 0, n) ? wg.BufferGetConstMappedRange(basket, 0, n) : NULL; if (!from) return 0;
    uint32_t solid = opaque ? 0xFF000000u : 0; int turned = s->format == WGPUTextureFormat_BGRA8Unorm;
    for (uint32_t y = 0; y < s->h; y++) {
        const uint8_t *q = from + (size_t)y * row; uint8_t *to = out + (size_t)y * s->w * 4;
        if (size == 8) for (uint32_t x = 0; x < s->w * 4; x++) { float v = from_half(((const uint16_t *)q)[x]); to[x] = opaque && x % 4 == 3 ? 255 : v <= 0 ? 0 : v >= 1 ? 255 : (uint8_t)(v * 255.f + .5f); }
        else if (!turned && !solid) memcpy(to, q, s->w * 4);
        else for (uint32_t x = 0; x < s->w; x++) { uint32_t v; memcpy(&v, q + x * 4, 4); if (turned) v = (v & 0xFF00FF00u) | (v >> 16 & 255) | (v & 255) << 16; v |= solid; memcpy(to + x * 4, &v, 4); }
    }
    wg.BufferUnmap(basket);
    return mistakes_n ? 2 : 1;
}
