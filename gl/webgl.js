// WebGLRenderingContext and WebGL2RenderingContext on the calls that gl.c replays. Made on the first use of WebGL in a page.
// `ask(id, what, ...)` reaches the host: 0 the list of calls, 1 make or resize, 2 run a buffer, 3 show the picture, 4 drop. `elementOf` puts an element of the page on a canvas.
((ask, bareOf, elementOf) => {
'use strict';
const LIST = 0, MAKE = 1, RUN = 2, SHOW = 3, DROP = 4;
const words = s => { const o = {}, l = s.split(' '); for (let i = 0; i < l.length; i += 2) o[l[i]] = l[i + 1] === '-1' ? -1 : parseInt(l[i + 1], 16); return o; };
const ONE = words('DEPTH_BUFFER_BIT 100 STENCIL_BUFFER_BIT 400 COLOR_BUFFER_BIT 4000 POINTS 0 LINES 1 LINE_LOOP 2 LINE_STRIP 3 TRIANGLES 4 TRIANGLE_STRIP 5 TRIANGLE_FAN 6 ZERO 0 ONE 1 SRC_COLOR 300 ONE_MINUS_SRC_COLOR 301 SRC_ALPHA 302 ONE_MINUS_SRC_ALPHA 303 DST_ALPHA 304 ONE_MINUS_DST_ALPHA 305 DST_COLOR 306 ONE_MINUS_DST_COLOR 307 SRC_ALPHA_SATURATE 308 FUNC_ADD 8006 BLEND_EQUATION 8009 BLEND_EQUATION_RGB 8009 BLEND_EQUATION_ALPHA 883d FUNC_SUBTRACT 800a FUNC_REVERSE_SUBTRACT 800b BLEND_DST_RGB 80c8 BLEND_SRC_RGB 80c9 BLEND_DST_ALPHA 80ca BLEND_SRC_ALPHA 80cb CONSTANT_COLOR 8001 ONE_MINUS_CONSTANT_COLOR 8002 CONSTANT_ALPHA 8003 ONE_MINUS_CONSTANT_ALPHA 8004 BLEND_COLOR 8005 ARRAY_BUFFER 8892 ELEMENT_ARRAY_BUFFER 8893 ARRAY_BUFFER_BINDING 8894 ELEMENT_ARRAY_BUFFER_BINDING 8895 STREAM_DRAW 88e0 STATIC_DRAW 88e4 DYNAMIC_DRAW 88e8 BUFFER_SIZE 8764 BUFFER_USAGE 8765 CURRENT_VERTEX_ATTRIB 8626 FRONT 404 BACK 405 FRONT_AND_BACK 408 TEXTURE_2D de1 CULL_FACE b44 BLEND be2 DITHER bd0 STENCIL_TEST b90 DEPTH_TEST b71 SCISSOR_TEST c11 POLYGON_OFFSET_FILL 8037 SAMPLE_ALPHA_TO_COVERAGE 809e SAMPLE_COVERAGE 80a0 NO_ERROR 0 INVALID_ENUM 500 INVALID_VALUE 501 INVALID_OPERATION 502 OUT_OF_MEMORY 505 CW 900 CCW 901 LINE_WIDTH b21 ALIASED_POINT_SIZE_RANGE 846d ALIASED_LINE_WIDTH_RANGE 846e CULL_FACE_MODE b45 FRONT_FACE b46 DEPTH_RANGE b70 DEPTH_WRITEMASK b72 DEPTH_CLEAR_VALUE b73 DEPTH_FUNC b74 STENCIL_CLEAR_VALUE b91 STENCIL_FUNC b92 STENCIL_FAIL b94 STENCIL_PASS_DEPTH_FAIL b95 STENCIL_PASS_DEPTH_PASS b96 STENCIL_REF b97 STENCIL_VALUE_MASK b93 STENCIL_WRITEMASK b98 STENCIL_BACK_FUNC 8800 STENCIL_BACK_FAIL 8801 STENCIL_BACK_PASS_DEPTH_FAIL 8802 STENCIL_BACK_PASS_DEPTH_PASS 8803 STENCIL_BACK_REF 8ca3 STENCIL_BACK_VALUE_MASK 8ca4 STENCIL_BACK_WRITEMASK 8ca5 VIEWPORT ba2 SCISSOR_BOX c10 COLOR_CLEAR_VALUE c22 COLOR_WRITEMASK c23 UNPACK_ALIGNMENT cf5 PACK_ALIGNMENT d05 MAX_TEXTURE_SIZE d33 MAX_VIEWPORT_DIMS d3a SUBPIXEL_BITS d50 RED_BITS d52 GREEN_BITS d53 BLUE_BITS d54 ALPHA_BITS d55 DEPTH_BITS d56 STENCIL_BITS d57 POLYGON_OFFSET_UNITS 2a00 POLYGON_OFFSET_FACTOR 8038 TEXTURE_BINDING_2D 8069 SAMPLE_BUFFERS 80a8 SAMPLES 80a9 SAMPLE_COVERAGE_VALUE 80aa SAMPLE_COVERAGE_INVERT 80ab COMPRESSED_TEXTURE_FORMATS 86a3 DONT_CARE 1100 FASTEST 1101 NICEST 1102 GENERATE_MIPMAP_HINT 8192 BYTE 1400 UNSIGNED_BYTE 1401 SHORT 1402 UNSIGNED_SHORT 1403 INT 1404 UNSIGNED_INT 1405 FLOAT 1406 DEPTH_COMPONENT 1902 ALPHA 1906 RGB 1907 RGBA 1908 LUMINANCE 1909 LUMINANCE_ALPHA 190a UNSIGNED_SHORT_4_4_4_4 8033 UNSIGNED_SHORT_5_5_5_1 8034 UNSIGNED_SHORT_5_6_5 8363 FRAGMENT_SHADER 8b30 VERTEX_SHADER 8b31 MAX_VERTEX_ATTRIBS 8869 MAX_VERTEX_UNIFORM_VECTORS 8dfb MAX_VARYING_VECTORS 8dfc MAX_COMBINED_TEXTURE_IMAGE_UNITS 8b4d MAX_VERTEX_TEXTURE_IMAGE_UNITS 8b4c MAX_TEXTURE_IMAGE_UNITS 8872 MAX_FRAGMENT_UNIFORM_VECTORS 8dfd SHADER_TYPE 8b4f DELETE_STATUS 8b80 LINK_STATUS 8b82 VALIDATE_STATUS 8b83 ATTACHED_SHADERS 8b85 ACTIVE_UNIFORMS 8b86 ACTIVE_ATTRIBUTES 8b89 SHADING_LANGUAGE_VERSION 8b8c CURRENT_PROGRAM 8b8d NEVER 200 LESS 201 EQUAL 202 LEQUAL 203 GREATER 204 NOTEQUAL 205 GEQUAL 206 ALWAYS 207 KEEP 1e00 REPLACE 1e01 INCR 1e02 DECR 1e03 INVERT 150a INCR_WRAP 8507 DECR_WRAP 8508 VENDOR 1f00 RENDERER 1f01 VERSION 1f02 NEAREST 2600 LINEAR 2601 NEAREST_MIPMAP_NEAREST 2700 LINEAR_MIPMAP_NEAREST 2701 NEAREST_MIPMAP_LINEAR 2702 LINEAR_MIPMAP_LINEAR 2703 TEXTURE_MAG_FILTER 2800 TEXTURE_MIN_FILTER 2801 TEXTURE_WRAP_S 2802 TEXTURE_WRAP_T 2803 TEXTURE 1702 TEXTURE_CUBE_MAP 8513 TEXTURE_BINDING_CUBE_MAP 8514 TEXTURE_CUBE_MAP_POSITIVE_X 8515 TEXTURE_CUBE_MAP_NEGATIVE_X 8516 TEXTURE_CUBE_MAP_POSITIVE_Y 8517 TEXTURE_CUBE_MAP_NEGATIVE_Y 8518 TEXTURE_CUBE_MAP_POSITIVE_Z 8519 TEXTURE_CUBE_MAP_NEGATIVE_Z 851a MAX_CUBE_MAP_TEXTURE_SIZE 851c TEXTURE0 84c0 TEXTURE1 84c1 TEXTURE2 84c2 TEXTURE3 84c3 TEXTURE4 84c4 TEXTURE5 84c5 TEXTURE6 84c6 TEXTURE7 84c7 TEXTURE8 84c8 TEXTURE9 84c9 TEXTURE10 84ca TEXTURE11 84cb TEXTURE12 84cc TEXTURE13 84cd TEXTURE14 84ce TEXTURE15 84cf TEXTURE16 84d0 TEXTURE17 84d1 TEXTURE18 84d2 TEXTURE19 84d3 TEXTURE20 84d4 TEXTURE21 84d5 TEXTURE22 84d6 TEXTURE23 84d7 TEXTURE24 84d8 TEXTURE25 84d9 TEXTURE26 84da TEXTURE27 84db TEXTURE28 84dc TEXTURE29 84dd TEXTURE30 84de TEXTURE31 84df ACTIVE_TEXTURE 84e0 REPEAT 2901 CLAMP_TO_EDGE 812f MIRRORED_REPEAT 8370 FLOAT_VEC2 8b50 FLOAT_VEC3 8b51 FLOAT_VEC4 8b52 INT_VEC2 8b53 INT_VEC3 8b54 INT_VEC4 8b55 BOOL 8b56 BOOL_VEC2 8b57 BOOL_VEC3 8b58 BOOL_VEC4 8b59 FLOAT_MAT2 8b5a FLOAT_MAT3 8b5b FLOAT_MAT4 8b5c SAMPLER_2D 8b5e SAMPLER_CUBE 8b60 VERTEX_ATTRIB_ARRAY_ENABLED 8622 VERTEX_ATTRIB_ARRAY_SIZE 8623 VERTEX_ATTRIB_ARRAY_STRIDE 8624 VERTEX_ATTRIB_ARRAY_TYPE 8625 VERTEX_ATTRIB_ARRAY_NORMALIZED 886a VERTEX_ATTRIB_ARRAY_POINTER 8645 VERTEX_ATTRIB_ARRAY_BUFFER_BINDING 889f IMPLEMENTATION_COLOR_READ_TYPE 8b9a IMPLEMENTATION_COLOR_READ_FORMAT 8b9b COMPILE_STATUS 8b81 LOW_FLOAT 8df0 MEDIUM_FLOAT 8df1 HIGH_FLOAT 8df2 LOW_INT 8df3 MEDIUM_INT 8df4 HIGH_INT 8df5 FRAMEBUFFER 8d40 RENDERBUFFER 8d41 RGBA4 8056 RGB5_A1 8057 RGB565 8d62 DEPTH_COMPONENT16 81a5 STENCIL_INDEX8 8d48 DEPTH_STENCIL 84f9 RENDERBUFFER_WIDTH 8d42 RENDERBUFFER_HEIGHT 8d43 RENDERBUFFER_INTERNAL_FORMAT 8d44 RENDERBUFFER_RED_SIZE 8d50 RENDERBUFFER_GREEN_SIZE 8d51 RENDERBUFFER_BLUE_SIZE 8d52 RENDERBUFFER_ALPHA_SIZE 8d53 RENDERBUFFER_DEPTH_SIZE 8d54 RENDERBUFFER_STENCIL_SIZE 8d55 FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE 8cd0 FRAMEBUFFER_ATTACHMENT_OBJECT_NAME 8cd1 FRAMEBUFFER_ATTACHMENT_TEXTURE_LEVEL 8cd2 FRAMEBUFFER_ATTACHMENT_TEXTURE_CUBE_MAP_FACE 8cd3 COLOR_ATTACHMENT0 8ce0 DEPTH_ATTACHMENT 8d00 STENCIL_ATTACHMENT 8d20 DEPTH_STENCIL_ATTACHMENT 821a NONE 0 FRAMEBUFFER_COMPLETE 8cd5 FRAMEBUFFER_INCOMPLETE_ATTACHMENT 8cd6 FRAMEBUFFER_INCOMPLETE_MISSING_ATTACHMENT 8cd7 FRAMEBUFFER_INCOMPLETE_DIMENSIONS 8cd9 FRAMEBUFFER_UNSUPPORTED 8cdd FRAMEBUFFER_BINDING 8ca6 RENDERBUFFER_BINDING 8ca7 MAX_RENDERBUFFER_SIZE 84e8 INVALID_FRAMEBUFFER_OPERATION 506 UNPACK_FLIP_Y_WEBGL 9240 UNPACK_PREMULTIPLY_ALPHA_WEBGL 9241 CONTEXT_LOST_WEBGL 9242 UNPACK_COLORSPACE_CONVERSION_WEBGL 9243 BROWSER_DEFAULT_WEBGL 9244 RGB8 8051 RGBA8 8058');
const TWO = words('READ_BUFFER c02 UNPACK_ROW_LENGTH cf2 UNPACK_SKIP_ROWS cf3 UNPACK_SKIP_PIXELS cf4 PACK_ROW_LENGTH d02 PACK_SKIP_ROWS d03 PACK_SKIP_PIXELS d04 COLOR 1800 DEPTH 1801 STENCIL 1802 RED 1903 RGB10_A2 8059 TEXTURE_BINDING_3D 806a UNPACK_SKIP_IMAGES 806d UNPACK_IMAGE_HEIGHT 806e TEXTURE_3D 806f TEXTURE_WRAP_R 8072 MAX_3D_TEXTURE_SIZE 8073 UNSIGNED_INT_2_10_10_10_REV 8368 MAX_ELEMENTS_VERTICES 80e8 MAX_ELEMENTS_INDICES 80e9 TEXTURE_MIN_LOD 813a TEXTURE_MAX_LOD 813b TEXTURE_BASE_LEVEL 813c TEXTURE_MAX_LEVEL 813d MIN 8007 MAX 8008 DEPTH_COMPONENT24 81a6 MAX_TEXTURE_LOD_BIAS 84fd TEXTURE_COMPARE_MODE 884c TEXTURE_COMPARE_FUNC 884d CURRENT_QUERY 8865 QUERY_RESULT 8866 QUERY_RESULT_AVAILABLE 8867 STREAM_READ 88e1 STREAM_COPY 88e2 STATIC_READ 88e5 STATIC_COPY 88e6 DYNAMIC_READ 88e9 DYNAMIC_COPY 88ea MAX_DRAW_BUFFERS 8824 DRAW_BUFFER0 8825 DRAW_BUFFER1 8826 DRAW_BUFFER2 8827 DRAW_BUFFER3 8828 DRAW_BUFFER4 8829 DRAW_BUFFER5 882a DRAW_BUFFER6 882b DRAW_BUFFER7 882c DRAW_BUFFER8 882d DRAW_BUFFER9 882e DRAW_BUFFER10 882f DRAW_BUFFER11 8830 DRAW_BUFFER12 8831 DRAW_BUFFER13 8832 DRAW_BUFFER14 8833 DRAW_BUFFER15 8834 MAX_FRAGMENT_UNIFORM_COMPONENTS 8b49 MAX_VERTEX_UNIFORM_COMPONENTS 8b4a SAMPLER_3D 8b5f SAMPLER_2D_SHADOW 8b62 FRAGMENT_SHADER_DERIVATIVE_HINT 8b8b PIXEL_PACK_BUFFER 88eb PIXEL_UNPACK_BUFFER 88ec PIXEL_PACK_BUFFER_BINDING 88ed PIXEL_UNPACK_BUFFER_BINDING 88ef FLOAT_MAT2x3 8b65 FLOAT_MAT2x4 8b66 FLOAT_MAT3x2 8b67 FLOAT_MAT3x4 8b68 FLOAT_MAT4x2 8b69 FLOAT_MAT4x3 8b6a SRGB 8c40 SRGB8 8c41 SRGB8_ALPHA8 8c43 COMPARE_REF_TO_TEXTURE 884e RGBA32F 8814 RGB32F 8815 RGBA16F 881a RGB16F 881b VERTEX_ATTRIB_ARRAY_INTEGER 88fd MAX_ARRAY_TEXTURE_LAYERS 88ff MIN_PROGRAM_TEXEL_OFFSET 8904 MAX_PROGRAM_TEXEL_OFFSET 8905 MAX_VARYING_COMPONENTS 8b4b TEXTURE_2D_ARRAY 8c1a TEXTURE_BINDING_2D_ARRAY 8c1d R11F_G11F_B10F 8c3a UNSIGNED_INT_10F_11F_11F_REV 8c3b RGB9_E5 8c3d UNSIGNED_INT_5_9_9_9_REV 8c3e TRANSFORM_FEEDBACK_BUFFER_MODE 8c7f MAX_TRANSFORM_FEEDBACK_SEPARATE_COMPONENTS 8c80 TRANSFORM_FEEDBACK_VARYINGS 8c83 TRANSFORM_FEEDBACK_BUFFER_START 8c84 TRANSFORM_FEEDBACK_BUFFER_SIZE 8c85 TRANSFORM_FEEDBACK_PRIMITIVES_WRITTEN 8c88 RASTERIZER_DISCARD 8c89 MAX_TRANSFORM_FEEDBACK_INTERLEAVED_COMPONENTS 8c8a MAX_TRANSFORM_FEEDBACK_SEPARATE_ATTRIBS 8c8b INTERLEAVED_ATTRIBS 8c8c SEPARATE_ATTRIBS 8c8d TRANSFORM_FEEDBACK_BUFFER 8c8e TRANSFORM_FEEDBACK_BUFFER_BINDING 8c8f RGBA32UI 8d70 RGB32UI 8d71 RGBA16UI 8d76 RGB16UI 8d77 RGBA8UI 8d7c RGB8UI 8d7d RGBA32I 8d82 RGB32I 8d83 RGBA16I 8d88 RGB16I 8d89 RGBA8I 8d8e RGB8I 8d8f RED_INTEGER 8d94 RGB_INTEGER 8d98 RGBA_INTEGER 8d99 SAMPLER_2D_ARRAY 8dc1 SAMPLER_2D_ARRAY_SHADOW 8dc4 SAMPLER_CUBE_SHADOW 8dc5 UNSIGNED_INT_VEC2 8dc6 UNSIGNED_INT_VEC3 8dc7 UNSIGNED_INT_VEC4 8dc8 INT_SAMPLER_2D 8dca INT_SAMPLER_3D 8dcb INT_SAMPLER_CUBE 8dcc INT_SAMPLER_2D_ARRAY 8dcf UNSIGNED_INT_SAMPLER_2D 8dd2 UNSIGNED_INT_SAMPLER_3D 8dd3 UNSIGNED_INT_SAMPLER_CUBE 8dd4 UNSIGNED_INT_SAMPLER_2D_ARRAY 8dd7 DEPTH_COMPONENT32F 8cac DEPTH32F_STENCIL8 8cad FLOAT_32_UNSIGNED_INT_24_8_REV 8dad FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING 8210 FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE 8211 FRAMEBUFFER_ATTACHMENT_RED_SIZE 8212 FRAMEBUFFER_ATTACHMENT_GREEN_SIZE 8213 FRAMEBUFFER_ATTACHMENT_BLUE_SIZE 8214 FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE 8215 FRAMEBUFFER_ATTACHMENT_DEPTH_SIZE 8216 FRAMEBUFFER_ATTACHMENT_STENCIL_SIZE 8217 FRAMEBUFFER_DEFAULT 8218 UNSIGNED_INT_24_8 84fa DEPTH24_STENCIL8 88f0 UNSIGNED_NORMALIZED 8c17 DRAW_FRAMEBUFFER_BINDING 8ca6 READ_FRAMEBUFFER 8ca8 DRAW_FRAMEBUFFER 8ca9 READ_FRAMEBUFFER_BINDING 8caa RENDERBUFFER_SAMPLES 8cab FRAMEBUFFER_ATTACHMENT_TEXTURE_LAYER 8cd4 MAX_COLOR_ATTACHMENTS 8cdf COLOR_ATTACHMENT1 8ce1 COLOR_ATTACHMENT2 8ce2 COLOR_ATTACHMENT3 8ce3 COLOR_ATTACHMENT4 8ce4 COLOR_ATTACHMENT5 8ce5 COLOR_ATTACHMENT6 8ce6 COLOR_ATTACHMENT7 8ce7 COLOR_ATTACHMENT8 8ce8 COLOR_ATTACHMENT9 8ce9 COLOR_ATTACHMENT10 8cea COLOR_ATTACHMENT11 8ceb COLOR_ATTACHMENT12 8cec COLOR_ATTACHMENT13 8ced COLOR_ATTACHMENT14 8cee COLOR_ATTACHMENT15 8cef FRAMEBUFFER_INCOMPLETE_MULTISAMPLE 8d56 MAX_SAMPLES 8d57 HALF_FLOAT 140b RG 8227 RG_INTEGER 8228 R8 8229 RG8 822b R16F 822d R32F 822e RG16F 822f RG32F 8230 R8I 8231 R8UI 8232 R16I 8233 R16UI 8234 R32I 8235 R32UI 8236 RG8I 8237 RG8UI 8238 RG16I 8239 RG16UI 823a RG32I 823b RG32UI 823c VERTEX_ARRAY_BINDING 85b5 R8_SNORM 8f94 RG8_SNORM 8f95 RGB8_SNORM 8f96 RGBA8_SNORM 8f97 SIGNED_NORMALIZED 8f9c COPY_READ_BUFFER 8f36 COPY_WRITE_BUFFER 8f37 COPY_READ_BUFFER_BINDING 8f36 COPY_WRITE_BUFFER_BINDING 8f37 UNIFORM_BUFFER 8a11 UNIFORM_BUFFER_BINDING 8a28 UNIFORM_BUFFER_START 8a29 UNIFORM_BUFFER_SIZE 8a2a MAX_VERTEX_UNIFORM_BLOCKS 8a2b MAX_FRAGMENT_UNIFORM_BLOCKS 8a2d MAX_COMBINED_UNIFORM_BLOCKS 8a2e MAX_UNIFORM_BUFFER_BINDINGS 8a2f MAX_UNIFORM_BLOCK_SIZE 8a30 MAX_COMBINED_VERTEX_UNIFORM_COMPONENTS 8a31 MAX_COMBINED_FRAGMENT_UNIFORM_COMPONENTS 8a33 UNIFORM_BUFFER_OFFSET_ALIGNMENT 8a34 ACTIVE_UNIFORM_BLOCKS 8a36 UNIFORM_TYPE 8a37 UNIFORM_SIZE 8a38 UNIFORM_BLOCK_INDEX 8a3a UNIFORM_OFFSET 8a3b UNIFORM_ARRAY_STRIDE 8a3c UNIFORM_MATRIX_STRIDE 8a3d UNIFORM_IS_ROW_MAJOR 8a3e UNIFORM_BLOCK_BINDING 8a3f UNIFORM_BLOCK_DATA_SIZE 8a40 UNIFORM_BLOCK_ACTIVE_UNIFORMS 8a42 UNIFORM_BLOCK_ACTIVE_UNIFORM_INDICES 8a43 UNIFORM_BLOCK_REFERENCED_BY_VERTEX_SHADER 8a44 UNIFORM_BLOCK_REFERENCED_BY_FRAGMENT_SHADER 8a46 INVALID_INDEX ffffffff MAX_VERTEX_OUTPUT_COMPONENTS 9122 MAX_FRAGMENT_INPUT_COMPONENTS 9125 MAX_SERVER_WAIT_TIMEOUT 9111 OBJECT_TYPE 9112 SYNC_CONDITION 9113 SYNC_STATUS 9114 SYNC_FLAGS 9115 SYNC_FENCE 9116 SYNC_GPU_COMMANDS_COMPLETE 9117 UNSIGNALED 9118 SIGNALED 9119 ALREADY_SIGNALED 911a TIMEOUT_EXPIRED 911b CONDITION_SATISFIED 911c WAIT_FAILED 911d SYNC_FLUSH_COMMANDS_BIT 1 VERTEX_ATTRIB_ARRAY_DIVISOR 88fe ANY_SAMPLES_PASSED 8c2f ANY_SAMPLES_PASSED_CONSERVATIVE 8d6a SAMPLER_BINDING 8919 RGB10_A2UI 906f INT_2_10_10_10_REV 8d9f TRANSFORM_FEEDBACK 8e22 TRANSFORM_FEEDBACK_PAUSED 8e23 TRANSFORM_FEEDBACK_ACTIVE 8e24 TRANSFORM_FEEDBACK_BINDING 8e25 TEXTURE_IMMUTABLE_FORMAT 912f MAX_ELEMENT_INDEX 8d6b TEXTURE_IMMUTABLE_LEVELS 82df TIMEOUT_IGNORED -1 MAX_CLIENT_WAIT_TIMEOUT_WEBGL 9247');
const K = { ...ONE, ...TWO };
const NOTHING = 0, ARRAY = 1, BOUND_BUFFER = 2, PICTURE = 3, IMAGE_DATA = 4;
const KEEP_ROOM = 1 << 22, PATIENCE = 1 << 20, SKIP = -1;

const OP = {}, plain = [];
ask(0, LIST).trim().split(' ').forEach((t, op) => { const [n, takes] = t.split(':'), two = n[0] === '2', name = two ? n.slice(1) : n; OP[name] = op; if (takes[0] !== '-') plain.push({ name, takes, two, op }); });

class WebGLObject { constructor(id) { this._id = id; } }
const kinds = ['', 'Buffer', 'Texture', 'Framebuffer', 'Renderbuffer', 'VertexArrayObject', 'Program', 'Shader', 'Sampler', 'Query', 'TransformFeedback'].map(n => n && ({ ['WebGL' + n]: class extends WebGLObject {} })['WebGL' + n]);
const [, BUFFER, TEXTURE, FRAMEBUFFER, RENDERBUFFER, VERTEX_ARRAY, PROGRAM, SHADER, SAMPLER, QUERY, FEEDBACK] = kinds.map((_, i) => i);
class WebGLUniformLocation { constructor(at, type) { this._at = at; this._type = type; } }
class WebGLActiveInfo { constructor(name, size, type) { this.name = name; this.size = size; this.type = type; } }
class WebGLShaderPrecisionFormat { constructor(low, high, precision) { this.rangeMin = low; this.rangeMax = high; this.precision = precision; } }
class WebGLSync {}

// What getParameter answers with, when it is not one whole number.
const names = s => s.split(' ').map(n => K[n] ?? parseInt(n, 16));
const YES_NO = new Set(names('BLEND CULL_FACE DEPTH_TEST DITHER POLYGON_OFFSET_FILL SAMPLE_ALPHA_TO_COVERAGE SAMPLE_COVERAGE SCISSOR_TEST STENCIL_TEST RASTERIZER_DISCARD DEPTH_WRITEMASK SAMPLE_COVERAGE_INVERT TRANSFORM_FEEDBACK_ACTIVE TRANSFORM_FEEDBACK_PAUSED'));
const FLOATS = new Map([[K.BLEND_COLOR, 4], [K.COLOR_CLEAR_VALUE, 4], [K.DEPTH_RANGE, 2], [K.ALIASED_POINT_SIZE_RANGE, 2], [K.ALIASED_LINE_WIDTH_RANGE, 2], ...names('DEPTH_CLEAR_VALUE LINE_WIDTH POLYGON_OFFSET_UNITS POLYGON_OFFSET_FACTOR SAMPLE_COVERAGE_VALUE MAX_TEXTURE_LOD_BIAS 84ff').map(k => [k, 1])]);
const INTS = new Map([[K.VIEWPORT, 4], [K.SCISSOR_BOX, 4], [K.MAX_VIEWPORT_DIMS, 2]]);
const UNSIGNED = new Set(names('STENCIL_VALUE_MASK STENCIL_WRITEMASK STENCIL_BACK_VALUE_MASK STENCIL_BACK_WRITEMASK MAX_ELEMENT_INDEX'));
const OBJECTS = new Map([[K.ARRAY_BUFFER_BINDING, BUFFER], [K.ELEMENT_ARRAY_BUFFER_BINDING, BUFFER], [K.COPY_READ_BUFFER_BINDING, BUFFER], [K.COPY_WRITE_BUFFER_BINDING, BUFFER], [K.PIXEL_PACK_BUFFER_BINDING, BUFFER], [K.PIXEL_UNPACK_BUFFER_BINDING, BUFFER], [K.UNIFORM_BUFFER_BINDING, BUFFER], [K.TRANSFORM_FEEDBACK_BUFFER_BINDING, BUFFER],
  [K.TEXTURE_BINDING_2D, TEXTURE], [K.TEXTURE_BINDING_CUBE_MAP, TEXTURE], [K.TEXTURE_BINDING_3D, TEXTURE], [K.TEXTURE_BINDING_2D_ARRAY, TEXTURE], [K.FRAMEBUFFER_BINDING, FRAMEBUFFER], [K.READ_FRAMEBUFFER_BINDING, FRAMEBUFFER],
  [K.RENDERBUFFER_BINDING, RENDERBUFFER], [K.VERTEX_ARRAY_BINDING, VERTEX_ARRAY], [K.CURRENT_PROGRAM, PROGRAM], [K.SAMPLER_BINDING, SAMPLER], [K.TRANSFORM_FEEDBACK_BINDING, FEEDBACK]]);
const UNPACK = new Set(names('UNPACK_FLIP_Y_WEBGL UNPACK_PREMULTIPLY_ALPHA_WEBGL UNPACK_ALIGNMENT UNPACK_ROW_LENGTH UNPACK_SKIP_PIXELS UNPACK_SKIP_ROWS UNPACK_IMAGE_HEIGHT UNPACK_SKIP_IMAGES'));
// Uniform types: how many numbers they hold and whether these are floats, ints, unsigned or booleans.
const TYPES = new Map([['FLOAT', 1, 'f'], ['FLOAT_VEC2', 2, 'f'], ['FLOAT_VEC3', 3, 'f'], ['FLOAT_VEC4', 4, 'f'], ['INT', 1, 'i'], ['INT_VEC2', 2, 'i'], ['INT_VEC3', 3, 'i'], ['INT_VEC4', 4, 'i'], ['BOOL', 1, 'b'], ['BOOL_VEC2', 2, 'b'], ['BOOL_VEC3', 3, 'b'], ['BOOL_VEC4', 4, 'b'],
  ['UNSIGNED_INT', 1, 'u'], ['UNSIGNED_INT_VEC2', 2, 'u'], ['UNSIGNED_INT_VEC3', 3, 'u'], ['UNSIGNED_INT_VEC4', 4, 'u'], ['FLOAT_MAT2', 4, 'f'], ['FLOAT_MAT3', 9, 'f'], ['FLOAT_MAT4', 16, 'f'], ['FLOAT_MAT2x3', 6, 'f'], ['FLOAT_MAT2x4', 8, 'f'], ['FLOAT_MAT3x2', 6, 'f'], ['FLOAT_MAT3x4', 12, 'f'], ['FLOAT_MAT4x2', 8, 'f'], ['FLOAT_MAT4x3', 12, 'f']].map(([n, size, of]) => [K[n], { size, of }]));

const astc = {}; ['4x4', '5x4', '5x5', '6x5', '6x6', '8x5', '8x6', '8x8', '10x5', '10x6', '10x8', '10x10', '12x10', '12x12'].forEach((s, i) => { astc[`COMPRESSED_RGBA_ASTC_${s}_KHR`] = 0x93B0 + i; astc[`COMPRESSED_SRGB8_ALPHA8_ASTC_${s}_KHR`] = 0x93D0 + i; });
const drawn = { MAX_COLOR_ATTACHMENTS_WEBGL: 0x8CDF, MAX_DRAW_BUFFERS_WEBGL: 0x8824 }; for (let i = 0; i < 16; i++) { drawn[`COLOR_ATTACHMENT${i}_WEBGL`] = 0x8CE0 + i; drawn[`DRAW_BUFFER${i}_WEBGL`] = 0x8825 + i; }
const half = { RGBA16F_EXT: 0x881A, RGB16F_EXT: 0x881B, FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE_EXT: 0x8211, UNSIGNED_NORMALIZED_EXT: 0x8C17 };
// name: [WebGL versions, what the driver must have, constants, methods as they are called here]
const EXTENSIONS = {
  ANGLE_instanced_arrays: [[1], '', { VERTEX_ATTRIB_ARRAY_DIVISOR_ANGLE: 0x88FE }, { drawArraysInstancedANGLE: '_drawArraysInstanced', drawElementsInstancedANGLE: '_drawElementsInstanced', vertexAttribDivisorANGLE: '_vertexAttribDivisor' }],
  EXT_blend_minmax: [[1], '', { MIN_EXT: 0x8007, MAX_EXT: 0x8008 }],
  EXT_clip_control: [[1, 2], 'GL_EXT_clip_control', { LOWER_LEFT_EXT: 0x8CA1, UPPER_LEFT_EXT: 0x8CA2, NEGATIVE_ONE_TO_ONE_EXT: 0x935E, ZERO_TO_ONE_EXT: 0x935F, CLIP_ORIGIN_EXT: 0x935C, CLIP_DEPTH_MODE_EXT: 0x935D }, { clipControlEXT: '_clipControl' }],
  EXT_color_buffer_float: [[2], 'GL_EXT_color_buffer_float', {}],
  EXT_color_buffer_half_float: [[1, 2], 'GL_EXT_color_buffer_half_float', half],
  EXT_float_blend: [[1, 2], 'GL_EXT_float_blend', {}],
  EXT_frag_depth: [[1], 'GL_EXT_frag_depth', {}],
  EXT_shader_texture_lod: [[1], 'GL_EXT_shader_texture_lod', {}],
  EXT_sRGB: [[1], '', { SRGB_EXT: 0x8C40, SRGB_ALPHA_EXT: 0x8C42, SRGB8_ALPHA8_EXT: 0x8C43, FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING_EXT: 0x8210 }],
  EXT_texture_compression_bptc: [[1, 2], 'GL_EXT_texture_compression_bptc', { COMPRESSED_RGBA_BPTC_UNORM_EXT: 0x8E8C, COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT: 0x8E8D, COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT: 0x8E8E, COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT: 0x8E8F }],
  EXT_texture_compression_rgtc: [[1, 2], 'GL_EXT_texture_compression_rgtc', { COMPRESSED_RED_RGTC1_EXT: 0x8DBB, COMPRESSED_SIGNED_RED_RGTC1_EXT: 0x8DBC, COMPRESSED_RED_GREEN_RGTC2_EXT: 0x8DBD, COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT: 0x8DBE }],
  EXT_texture_filter_anisotropic: [[1, 2], 'GL_EXT_texture_filter_anisotropic', { TEXTURE_MAX_ANISOTROPY_EXT: 0x84FE, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84FF }],
  EXT_texture_mirror_clamp_to_edge: [[1, 2], 'GL_EXT_texture_mirror_clamp_to_edge', { MIRROR_CLAMP_TO_EDGE_EXT: 0x8743 }],
  KHR_parallel_shader_compile: [[1, 2], '', { COMPLETION_STATUS_KHR: 0x91B1 }],
  OES_draw_buffers_indexed: [[2], 'GL_OES_draw_buffers_indexed', {}, { enableiOES: '_enableiOES', disableiOES: '_disableiOES', colorMaskiOES: '_colorMaskiOES', blendEquationSeparateiOES: '_blendEquationSeparateiOES', blendFuncSeparateiOES: '_blendFuncSeparateiOES', blendEquationiOES: '_blendEquationi', blendFunciOES: '_blendFunci' }],
  OES_element_index_uint: [[1], '', {}], OES_fbo_render_mipmap: [[1], '', {}], OES_standard_derivatives: [[1], '', { FRAGMENT_SHADER_DERIVATIVE_HINT_OES: 0x8B8B }],
  OES_texture_float: [[1], 'GL_OES_texture_float', {}], OES_texture_float_linear: [[1, 2], 'GL_OES_texture_float_linear', {}], OES_texture_half_float: [[1], 'GL_OES_texture_half_float', { HALF_FLOAT_OES: 0x8D61 }], OES_texture_half_float_linear: [[1], 'GL_OES_texture_half_float_linear', {}],
  OES_vertex_array_object: [[1], '', { VERTEX_ARRAY_BINDING_OES: 0x85B5 }, { createVertexArrayOES: '_createVertexArray', deleteVertexArrayOES: '_deleteVertexArray', bindVertexArrayOES: '_bindVertexArray', isVertexArrayOES: '_isVertexArray' }],
  WEBGL_color_buffer_float: [[1], 'GL_EXT_color_buffer_float', { RGBA32F_EXT: 0x8814, FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE_EXT: 0x8211, UNSIGNED_NORMALIZED_EXT: 0x8C17 }],
  WEBGL_compressed_texture_astc: [[1, 2], 'GL_KHR_texture_compression_astc_ldr', astc, { getSupportedProfiles: '_astcProfiles' }],
  WEBGL_compressed_texture_etc: [[1, 2], '', { COMPRESSED_R11_EAC: 0x9270, COMPRESSED_SIGNED_R11_EAC: 0x9271, COMPRESSED_RG11_EAC: 0x9272, COMPRESSED_SIGNED_RG11_EAC: 0x9273, COMPRESSED_RGB8_ETC2: 0x9274, COMPRESSED_SRGB8_ETC2: 0x9275, COMPRESSED_RGB8_PUNCHTHROUGH_ALPHA1_ETC2: 0x9276, COMPRESSED_SRGB8_PUNCHTHROUGH_ALPHA1_ETC2: 0x9277, COMPRESSED_RGBA8_ETC2_EAC: 0x9278, COMPRESSED_SRGB8_ALPHA8_ETC2_EAC: 0x9279 }],
  WEBGL_compressed_texture_etc1: [[1, 2], 'GL_OES_compressed_ETC1_RGB8_texture', { COMPRESSED_RGB_ETC1_WEBGL: 0x8D64 }],
  WEBGL_compressed_texture_s3tc: [[1, 2], 'GL_EXT_texture_compression_s3tc', { COMPRESSED_RGB_S3TC_DXT1_EXT: 0x83F0, COMPRESSED_RGBA_S3TC_DXT1_EXT: 0x83F1, COMPRESSED_RGBA_S3TC_DXT3_EXT: 0x83F2, COMPRESSED_RGBA_S3TC_DXT5_EXT: 0x83F3 }],
  WEBGL_compressed_texture_s3tc_srgb: [[1, 2], 'GL_EXT_texture_compression_s3tc_srgb', { COMPRESSED_SRGB_S3TC_DXT1_EXT: 0x8C4C, COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT: 0x8C4D, COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT: 0x8C4E, COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT: 0x8C4F }],
  WEBGL_debug_renderer_info: [[1, 2], '', { UNMASKED_VENDOR_WEBGL: 0x9245, UNMASKED_RENDERER_WEBGL: 0x9246 }],
  WEBGL_depth_texture: [[1], '', { UNSIGNED_INT_24_8_WEBGL: 0x84FA }],
  WEBGL_draw_buffers: [[1], '', drawn, { drawBuffersWEBGL: '_drawBuffers' }],
  WEBGL_multi_draw: [[1, 2], '', {}, { multiDrawArraysWEBGL: '_multiArrays', multiDrawElementsWEBGL: '_multiElements', multiDrawArraysInstancedWEBGL: '_multiArraysInstanced', multiDrawElementsInstancedWEBGL: '_multiElementsInstanced' }],
  WEBGL_lose_context: [[1, 2], '', {}, { loseContext: '_lose', restoreContext: '_restore' }],
};

const bytesOf = (v, from = 0, count = 0) => {
  if (!ArrayBuffer.isView(v)) return new Uint8Array(v);
  const size = v.BYTES_PER_ELEMENT || 1;
  return new Uint8Array(v.buffer, v.byteOffset + from * size, count ? count * size : v.byteLength - from * size);
};
const latin = b => { let s = ''; for (let i = 0; i < b.length && b[i]; i++) s += String.fromCharCode(b[i]); return s; };
// What other drivers than Chrome's do in their own way. Browsers on a computer calculate mediump, and read textures, in full precision. The software driver takes 16 bits for both.
// The usual noise, fract(sin(x) * 43758.5453), shows the last digits of the sine, so shaders bring the sine that Chrome's software renderer has.
const WAVES = ['float', 'vec2', 'vec3', 'vec4'].map(t => `T kgl_wave(T z){z=.25-abs(z-floor(z+.5));T y=z*z;return((74.43886*y-41.169369)*y+6.2823086)*z;}T kgl_sin(T x){return kgl_wave(x*-.159154943+.25);}T kgl_cos(T x){return kgl_wave(x*.159154943);}T kgl_tan(T x){return kgl_sin(x)/kgl_cos(x);}`.replace(/\bT\b/g, 'highp ' + t)).join('') + '\n';
// Chrome has one slope for two by two pixels, taken from the even row and column. Drivers here have one for each row and column.
const SLOPES = ['float', 'vec2', 'vec3', 'vec4'].map(t => `T kgl_dFdx(T v){T d=dFdx(v);return d-dFdy(d)*mod(floor(gl_FragCoord.y),2.);}T kgl_dFdy(T v){T d=dFdy(v);return d-dFdx(d)*mod(floor(gl_FragCoord.x),2.);}T kgl_fwidth(T v){return abs(kgl_dFdx(v))+abs(kgl_dFdy(v));}`.replace(/\bT\b/g, 'highp ' + t)).join('') + '\n';
const settled = (source, same) => {
  // The number of a draw among many: a uniform here, set before each of them.
  const drawn = /\bgl_DrawID\b/.test(source); if (drawn) source = source.replace(/^\s*#\s*extension\s+GL_ANGLE_multi_draw\b.*$/gm, '').replace(/\bgl_DrawID\b/g, 'kgl_DrawID').replace(/\bGL_ANGLE_multi_draw\b/g, 'kgl_multi_draw');
  let own = source, extra = drawn ? '\n#define kgl_multi_draw 1\nuniform int kgl_DrawID;\n' : '';
  if (!same) {
    const full = source.replace(/\b(mediump|lowp)\b/g, 'highp'), waved = full.replace(/\b(sin|cos|tan)(?=\s*\()/g, 'kgl_$1'); own = waved.replace(/\b(dFdx|dFdy|fwidth)(?=\s*\()/g, 'kgl_$1');
    extra = 'precision highp int;precision highp sampler2D;precision highp samplerCube;' + (waved === full ? '\n' : WAVES) + (own === waved ? '' : SLOPES) + extra;
  }
  if (!extra) return source;
  // They go in after the last line that must come first.
  const lines = own.split('\n'); let depth = 0, at = 0, due = false;
  lines.forEach((l, i) => { if (/^\s*#\s*if/.test(l)) depth++; else if (/^\s*#\s*endif/.test(l)) depth--; else if (/^\s*#\s*(version|extension)/.test(l)) due = true; if (due && !depth) { at = i + 1; due = false; } });
  return lines.slice(0, at).map(l => l + '\n').join('') + extra + lines.slice(at).join('\n');
};
const idOf = o => o ? o._id : 0;

class Calls {
  constructor(canvas, version, asked) {
    const attrs = { alpha: true, antialias: true, depth: true, desynchronized: false, failIfMajorPerformanceCaveat: false, powerPreference: 'default', premultipliedAlpha: true, preserveDrawingBuffer: false, stencil: false, xrCompatible: false };
    for (const k in asked) if (k in attrs && asked[k] !== undefined) attrs[k] = typeof attrs[k] === 'boolean' ? !!asked[k] : asked[k];
    const hide = (k, value) => Object.defineProperty(this, k, { value, writable: true });
    this.canvas = canvas; this.drawingBufferColorSpace = 'srgb'; this.unpackColorSpace = 'srgb';
    hide('_attrs', attrs); hide('_version', version); hide('_objects', [null]); hide('_free', []); hide('_lost', false); hide('_given', new Map()); hide('_all', null);
    hide('_at', 0); hide('_size', ''); hide('_program', null); hide('_loose', []); hide('_state', { frame: false, cut: false, off: false, near: false, mark: false, color: true, depth: true, front: true, behind: true, busy: 0, parts: true, wiped: -1, multiply: false, turned: false }); hide('_i', null); hide('_f', null); hide('_b', null); this._room(1 << 14);
  }
  // Whether the driver is the one that Chrome draws with. It needs no help to come to the same pixels.
  get _chromes() { const value = latin(new Uint8Array(this._ask(OP.extensions))).includes('GL_CHROMIUM_'); Object.defineProperty(this, '_chromes', { value }); return value; }
  _start() { const a = this._attrs; this._size = this._now(); return !!ask(this.canvas._id, MAKE, this.drawingBufferWidth, this.drawingBufferHeight, a.alpha | a.depth << 1 | a.stencil << 2 | a.antialias << 3 | a.premultipliedAlpha << 4 | a.preserveDrawingBuffer << 5 | (this._version === 2) << 6); }
  get drawingBufferWidth() { return Math.max(1, this.canvas.width); } get drawingBufferHeight() { return Math.max(1, this.canvas.height); } get drawingBufferFormat() { return this._attrs.alpha ? K.RGBA8 : K.RGB8; }

  // The buffer
  _room(n) { const old = this._i, m = new ArrayBuffer(n * 4); this._i = new Int32Array(m); this._f = new Float32Array(m); this._b = new Uint8Array(m); if (old) this._i.set(old.subarray(0, this._at)); }
  // Room for a call with `n` words. Answers where they start.
  _call(op, n) {
    if (this._at + n + 2 > this._i.length) { if (this._at + n > KEEP_ROOM) this._send(); if (this._at + n + 2 > this._i.length) this._room(Math.max(this._i.length * 2, this._at + n + 2)); }
    const at = this._at; this._i[at] = op; this._i[at + 1] = n; this._at = at + n + 2; return at + 2;
  }
  _send(source = 0) {
    if (this._loose.length) this._loose = [];
    if (!this._at) return null;
    const b = this._b.subarray(0, this._at * 4); this._at = 0;
    const r = this._lost ? null : ask(this.canvas._id, RUN, b, source);
    if (this._i.length > KEEP_ROOM) { this._i = null; this._room(1 << 14); }
    return r;
  }
  _put(op, ...v) { const p = this._call(op, v.length); for (let i = 0; i < v.length; i++) this._i[p + i] = v[i]; }
  _ask(op, ...v) { this._put(op, ...v); return this._send() || new ArrayBuffer(0); }
  _int(op, ...v) { return new Int32Array(this._ask(op, ...v))[0] ?? 0; }
  // A call with whole numbers and a string at its end.
  _text(op, head, s) {
    const p = this._call(op, head.length + (s.length >> 2) + 1); for (let i = 0; i < head.length; i++) this._i[p + i] = head[i];
    this._i[p + head.length + (s.length >> 2)] = 0; let q = (p + head.length) * 4;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); this._b[q++] = c < 128 ? c : 63; }
  }
  _data(op, head, bytes) { const p = this._call(op, head.length + (bytes.length + 3 >> 2)); for (let i = 0; i < head.length; i++) this._i[p + i] = head[i]; this._b.set(bytes, (p + head.length) * 4); }

  // What the page browser layer calls: the picture must be up to date, the frame is over, the canvas has a new size.
  _flush() { this._send(); this._show(0); }
  // Runs what waits now, for a picture that comes along. When nothing was drawn since everything was cleared, the clear goes behind it, where it may still turn out to be pointless.
  _later(run) {
    const s = this._state, again = !s.frame && s.wiped >= 0 && this._loose.length === 1 && this._loose[0][0] === s.wiped ? this._i[s.wiped + 2] : 0;
    if (again) this._i[s.wiped] = SKIP;
    run();
    if (again) this.clear(again);
  }
  // A canvas that does not show keeps its calls. Pages draw every scene at every moment, and most of those pictures are cleared before anyone looks.
  _present(seen) { if (!seen && this._at < PATIENCE) return; this._send(); if (seen) this._show(1); }
  _show(end) { if (this._lost) return; const c = this.canvas, u = c._users; if (u) { c._users = null; for (const x of u) x._flush(); } ask(c._id, SHOW, end); }
  _reset() { for (const [at] of this._loose) this._i[at] = SKIP; this._send(); if (!this._lost) this._start(); }
  // Chrome keeps the picture when a page sets the size a canvas already has.
  _now() { return this.drawingBufferWidth + 'x' + this.drawingBufferHeight; } _same() { return this._size === this._now(); }
  _lose() { this._send(); if (!this._lost) ask(this.canvas._id, DROP); this._lost = true; } _restore() {}

  _make(kind, type = 0) { const id = this._free.pop() ?? this._objects.length, o = new kinds[kind](id); this._objects[id] = o; this._put(OP.create, id, kind, type); return o; }
  _drop(o) { if (!o || !o._id) return; this._put(OP.discard, o._id); this._objects[o._id] = null; this._free.push(o._id); o._id = 0; }
  _is(o, kind) { return o instanceof kinds[kind] && o._id > 0; }
  _object(id) { return this._objects[id] || null; }

  createShader(type) { const s = this._make(SHADER, type); s._type = type; s._source = ''; return s; }
  getContextAttributes() { return this._lost ? null : { ...this._attrs }; } isContextLost() { return this._lost; }
  flush() {} finish() { this._send(); } getError() { return this._int(OP.lastError); } checkFramebufferStatus(t) { return this._int(OP.frameStatus, t); }

  getSupportedExtensions() { if (!this._all) { const has = new Set(latin(new Uint8Array(this._ask(OP.extensions))).split(' ')); this._all = Object.keys(EXTENSIONS).filter(n => EXTENSIONS[n][0].includes(this._version) && (!EXTENSIONS[n][1] || has.has(EXTENSIONS[n][1]))); } return this._all.slice(); }
  getExtension(name) {
    const n = this.getSupportedExtensions().find(x => x.toLowerCase() === String(name).toLowerCase()); if (!n) return null;
    if (!this._given.has(n)) { const [, , values, methods] = EXTENSIONS[n], x = { ...values }; for (const k in methods) x[k] = (...a) => this[methods[k]](...a); this._given.set(n, x); }
    return this._given.get(n);
  }
  getShaderPrecisionFormat(stage, kind) { return kind >= K.LOW_INT ? new WebGLShaderPrecisionFormat(31, 30, 0) : new WebGLShaderPrecisionFormat(127, 127, 23); }

  // Shaders and programs
  shaderSource(s, t) { s._source = String(t); } getShaderSource(s) { return s._source; }
  compileShader(s) { this._text(OP.compileShader, [idOf(s)], settled(s._source, this._chromes)); }
  getShaderParameter(s, k) { return k === K.SHADER_TYPE ? s._type : k === K.DELETE_STATUS ? !s._id : k === 0x91B1 ? true : !!this._int(OP.shaderInt, idOf(s), k); }
  getShaderInfoLog(s) { return latin(new Uint8Array(this._ask(OP.shaderLog, idOf(s)))); } getProgramInfoLog(p) { return latin(new Uint8Array(this._ask(OP.programLog, idOf(p)))); }
  getTranslatedShaderSource(s) { return s._source; }
  bindAttribLocation(p, i, n) { this._text(OP.bindAttribLocation, [idOf(p), i], String(n)); }
  attachShader(p, s) { (p._shaders ||= []).push(s); this._put(OP.attachShader, idOf(p), idOf(s)); } detachShader(p, s) { p._shaders = (p._shaders || []).filter(x => x !== s); this._put(OP.detachShader, idOf(p), idOf(s)); } getAttachedShaders(p) { return (p._shaders || []).slice(); }
  linkProgram(p) { p._facts = null; this._put(OP.linkProgram, idOf(p)); }
  _facts(p) {
    if (p._facts) return p._facts;
    const f = JSON.parse(latin(new Uint8Array(this._ask(OP.program, idOf(p)))) || '{"linked":0,"attribs":[],"uniforms":[],"blocks":[],"varyings":[]}');
    f.at = new Map(); f.names = new Map();
    f.uniforms.forEach((u, i) => {
      const [name, , type, , , , , , ...at] = u, stem = name.replace(/\[0\]$/, ''); f.names.set(name, i); f.names.set(stem, i);
      if (at[0] >= 0) f.at.set(stem, [at[0], type]);
      if (stem !== name) at.forEach((l, k) => { if (l >= 0) f.at.set(`${stem}[${k}]`, [l, type]); });
    });
    return p._facts = f;
  }
  getProgramParameter(p, k) {
    if (k === K.DELETE_STATUS) return !p._id; if (k === 0x91B1) return true; if (k === K.ATTACHED_SHADERS) return (p._shaders || []).length;
    if (k === K.VALIDATE_STATUS) return !!this._int(OP.programInt, idOf(p), k);
    const f = this._facts(p);
    return k === K.LINK_STATUS ? !!f.linked : k === K.ACTIVE_ATTRIBUTES ? f.attribs.length : k === K.ACTIVE_UNIFORMS ? f.uniforms.length : k === K.ACTIVE_UNIFORM_BLOCKS ? f.blocks.length : k === K.TRANSFORM_FEEDBACK_VARYINGS ? f.varyings.length : this._int(OP.programInt, idOf(p), k);
  }
  getActiveAttrib(p, i) { const a = this._facts(p).attribs[i]; return a ? new WebGLActiveInfo(a[0], a[1], a[2]) : null; } getActiveUniform(p, i) { const a = this._facts(p).uniforms[i]; return a ? new WebGLActiveInfo(a[0], a[1], a[2]) : null; }
  getAttribLocation(p, n) { const a = this._facts(p).attribs.find(x => x[0] === n); return a ? a[3] : -1; }
  getUniformLocation(p, n) { const a = this._facts(p).at.get(String(n)); return a ? new WebGLUniformLocation(a[0], a[1]) : null; }
  getUniform(p, l) { const { size, of } = TYPES.get(l._type) || { size: 1, of: 'i' }, r = this._ask(OP.uniformValue, idOf(p), l._at, of === 'f' ? 1 : 0), v = of === 'f' ? new Float32Array(r, 0, size) : of === 'u' ? new Uint32Array(r, 0, size) : new Int32Array(r, 0, size); return of === 'b' ? (size === 1 ? !!v[0] : Array.from(v, Boolean)) : size === 1 ? v[0] : v; }

  // Buffers and vertices
  bufferData(target, data, usage, from, count) {
    if (data === null || typeof data !== 'object') { this._put(OP.bufferData, target, data || 0, usage, 0); return; }
    const b = bytesOf(data, from, count); this._data(OP.bufferData, [target, b.length, usage, 1], b);
  }
  bufferSubData(target, at, data, from, count) { const b = bytesOf(data, from, count); this._data(OP.bufferSubData, [target, at, b.length], b); }
  getBufferParameter(t, k) { return this._int(OP.bufferParameter, t, k); }
  getVertexAttrib(i, k) { const o = k === K.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING, r = this._ask(OP.vertexValue, i, k, o ? 1 : 0); if (o) return this._object(new Int32Array(r)[0]); const v = new Float32Array(r); return k === K.CURRENT_VERTEX_ATTRIB ? v : k === K.VERTEX_ATTRIB_ARRAY_ENABLED || k === K.VERTEX_ATTRIB_ARRAY_NORMALIZED ? !!v[0] : v[0]; }
  getVertexAttribOffset(i) { return this._int(OP.vertexOffset, i); }
  vertexAttrib1f(i, x) { this.vertexAttrib4f(i, x, 0, 0, 1); } vertexAttrib2f(i, x, y) { this.vertexAttrib4f(i, x, y, 0, 1); } vertexAttrib3f(i, x, y, z) { this.vertexAttrib4f(i, x, y, z, 1); }
  vertexAttrib1fv(i, v) { this.vertexAttrib4f(i, v[0], 0, 0, 1); } vertexAttrib2fv(i, v) { this.vertexAttrib4f(i, v[0], v[1], 0, 1); } vertexAttrib3fv(i, v) { this.vertexAttrib4f(i, v[0], v[1], v[2], 1); } vertexAttrib4fv(i, v) { this.vertexAttrib4f(i, v[0], v[1], v[2], v[3]); }

  // Textures and pixels
  _upload(sub, dims, target, level, internal, x, y, z, w, h, d, format, type, source, from) {
    let kind = NOTHING, size = 0, sw = 0, sh = 0, bytes = null, node = 0;
    // A bitmap comes as it was made, whatever the page has set for turning it over and for its alpha.
    if (source?._bitmap) {
      const { turned, multiply } = this._state, own = bareOf(source), set = (up, by) => { this.pixelStorei(K.UNPACK_FLIP_Y_WEBGL, up); this.pixelStorei(K.UNPACK_PREMULTIPLY_ALPHA_WEBGL, by); };
      set(false, !own); this._upload(sub, dims, target, level, internal, x, y, z, w, h, d, format, type, own || source._bitmap); set(turned, multiply); return;
    }
    if (typeof source === 'number') { kind = BOUND_BUFFER; size = source; }
    else if (ArrayBuffer.isView(source) || source instanceof ArrayBuffer) { kind = ARRAY; bytes = bytesOf(source, from); size = bytes.length; }
    else if (source && (source.data || !this._state.multiply && (source = bareOf(source) || source).data)) { kind = IMAGE_DATA; bytes = bytesOf(source.data); size = bytes.length; sw = source.width; sh = source.height; }
    else if (source?.getContext && !(source.width && source.height)) kind = IMAGE_DATA;
    else if (source) { kind = PICTURE; if (source._drawing) source = source._drawing(); if (!source) return; source._ctx?._flush?.(); node = source._id; }
    const p = this._call(OP.upload, 17 + (bytes ? bytes.length + 3 >> 2 : 0)), I = this._i;
    I[p] = sub; I[p + 1] = dims; I[p + 2] = target; I[p + 3] = level; I[p + 4] = internal; I[p + 5] = x; I[p + 6] = y; I[p + 7] = z; I[p + 8] = w; I[p + 9] = h; I[p + 10] = d; I[p + 11] = format; I[p + 12] = type; I[p + 13] = kind; I[p + 14] = size; I[p + 15] = sw; I[p + 16] = sh;
    if (bytes) this._b.set(bytes, (p + 17) * 4);
    if (node) this._later(() => this._send(node));
  }
  texImage2D(target, level, internal, ...a) { if (a.length < 6) this._upload(0, 2, target, level, internal, 0, 0, 0, -1, -1, 1, a[0], a[1], a[2]); else this._upload(0, 2, target, level, internal, 0, 0, 0, a[0], a[1], 1, a[3], a[4], a[5], a[6]); }
  texSubImage2D(target, level, x, y, ...a) { if (a.length < 5) this._upload(1, 2, target, level, 0, x, y, 0, -1, -1, 1, a[0], a[1], a[2]); else this._upload(1, 2, target, level, 0, x, y, 0, a[0], a[1], 1, a[2], a[3], a[4], a[5]); }
  texElementSubImage2D(target, level, x, y, element) { const c = elementOf(this, arguments); if (c) this.texSubImage2D(target, level, x | 0, y | 0, K.RGBA, K.UNSIGNED_BYTE, c); }
  _compressed(sub, dims, target, level, internal, x, y, z, w, h, d, format, data, from, count) { const b = bytesOf(data, from, count); this._data(OP.compressed, [sub, dims, target, level, internal, x, y, z, w, h, d, format, 0, 0, b.length, 0, 0], b); }
  compressedTexImage2D(target, level, internal, w, h, border, data, from, count) { this._compressed(0, 2, target, level, internal, 0, 0, 0, w, h, 1, internal, data, from, count); }
  compressedTexSubImage2D(target, level, x, y, w, h, format, data, from, count) { this._compressed(1, 2, target, level, 0, x, y, 0, w, h, 1, format, data, from, count); }
  _astcProfiles() { return ['ldr']; }
  readPixels(x, y, w, h, format, type, to, from = 0) {
    if (typeof to === 'number') { this._put(OP.readPixels, x, y, w, h, format, type, 1, to); return; }
    const out = bytesOf(to, from); out.set(new Uint8Array(this._ask(OP.readPixels, x, y, w, h, format, type, 0, to ? Math.min(out.length, 2 ** 31 - 1) : -1)));
  }
  getTexParameter(t, k) { const r = this._ask(OP.textureValue, t, k), v = new Float32Array(r)[0]; return k === K.TEXTURE_IMMUTABLE_FORMAT ? !!v : v; }
  getRenderbufferParameter(t, k) { return this._int(OP.renderbufferInt, t, k); }
  getFramebufferAttachmentParameter(t, at, k) { const v = this._int(OP.attached, t, at, k); return k === K.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME ? this._object(v) : v; }
  _drawBuffers(l) { this._put(OP.drawBuffers, l.length, ...l); }

  getParameter(k) {
    switch (k) {
      case K.VERSION: return this._version === 2 ? 'WebGL 2.0 (OpenGL ES 3.0 Chromium)' : 'WebGL 1.0 (OpenGL ES 2.0 Chromium)';
      case K.SHADING_LANGUAGE_VERSION: return this._version === 2 ? 'WebGL GLSL ES 3.00 (OpenGL ES GLSL ES 3.0 Chromium)' : 'WebGL GLSL ES 1.0 (OpenGL ES GLSL ES 1.0 Chromium)';
      case K.VENDOR: case 0x9245: return 'WebKit'; case K.RENDERER: case 0x9246: return 'WebKit WebGL';
      case K.UNPACK_COLORSPACE_CONVERSION_WEBGL: return K.BROWSER_DEFAULT_WEBGL;
      case K.COMPRESSED_TEXTURE_FORMATS: return new Uint32Array(this.getSupportedExtensions().filter(n => /compress/.test(n)).flatMap(n => Object.values(EXTENSIONS[n][2])));
      case K.COLOR_WRITEMASK: return Array.from(new Int32Array(this._ask(OP.ints, k, 4)), Boolean);
    }
    if (OBJECTS.has(k)) return this._object(this._int(OP.bound, k, OBJECTS.get(k)));
    if (UNPACK.has(k)) { const v = this._int(OP.unpackValue, k); return k === K.UNPACK_FLIP_Y_WEBGL || k === K.UNPACK_PREMULTIPLY_ALPHA_WEBGL ? !!v : v; }
    if (FLOATS.has(k)) { const n = FLOATS.get(k), v = new Float32Array(this._ask(OP.floats, k, n)); return n > 1 ? v : v[0]; }
    if (INTS.has(k)) return new Int32Array(this._ask(OP.ints, k, INTS.get(k)));
    const v = this._int(OP.ints, k, 1);
    if (v === K.COLOR_ATTACHMENT0 && (k === K.READ_BUFFER || k === K.DRAW_BUFFER0) && !this._int(OP.bound, k === K.READ_BUFFER ? K.READ_FRAMEBUFFER_BINDING : K.FRAMEBUFFER_BINDING, FRAMEBUFFER)) return K.BACK;
    return YES_NO.has(k) ? !!v : UNSIGNED.has(k) ? v >>> 0 : v;
  }
  isEnabled(k) { return !!this._int(OP.isEnabled, k); }
}

class Calls2 extends Calls {
  texImage3D(target, level, internal, w, h, d, border, format, type, source, from) { this._upload(0, 3, target, level, internal, 0, 0, 0, w, h, d, format, type, source, from); }
  texSubImage3D(target, level, x, y, z, w, h, d, format, type, source, from) { this._upload(1, 3, target, level, 0, x, y, z, w, h, d, format, type, source, from); }
  compressedTexImage3D(target, level, internal, w, h, d, border, data, from, count) { this._compressed(0, 3, target, level, internal, 0, 0, 0, w, h, d, internal, data, from, count); }
  compressedTexSubImage3D(target, level, x, y, z, w, h, d, format, data, from, count) { this._compressed(1, 3, target, level, 0, x, y, z, w, h, d, format, data, from, count); }
  drawBuffers(l) { this._drawBuffers(l); } invalidateFramebuffer(t, l) { this._put(OP.invalidateFramebuffer, t, l.length, ...l); } invalidateSubFramebuffer() {}
  drawRangeElements(mode, first, last, count, type, at) { this.drawElements(mode, count, type, at); }
  clearBufferfv(b, i, v, from = 0) { const n = Math.max(0, Math.min(b === K.COLOR ? 4 : 1, v.length - from)), p = this._call(OP.clearBufferfv, 2 + n); this._i[p] = b; this._i[p + 1] = i; for (let k = 0; k < n; k++) this._f[p + 2 + k] = v[from + k]; }
  clearBufferiv(b, i, v, from = 0) { this._put(OP.clearBufferiv, b, i, ...Array.from(v).slice(from, from + 4)); } clearBufferuiv(b, i, v, from = 0) { this._put(OP.clearBufferuiv, b, i, ...Array.from(v).slice(from, from + 4)); }
  vertexAttribI4iv(i, v) { this.vertexAttribI4i(i, v[0], v[1], v[2], v[3]); } vertexAttribI4uiv(i, v) { this.vertexAttribI4ui(i, v[0], v[1], v[2], v[3]); }
  getBufferSubData(target, at, to, from = 0, count = 0) { const out = bytesOf(to, from, count); out.set(new Uint8Array(this._ask(OP.bufferPart, target, at, out.length))); }
  transformFeedbackVaryings(p, l, mode) { this._text(OP.transformFeedbackVaryings, [idOf(p), mode, l.length], l.join('\0')); } getTransformFeedbackVarying(p, i) { const a = this._facts(p).varyings[i]; return a ? new WebGLActiveInfo(...a) : null; }
  getFragDataLocation(p, n) { this._text(OP.fragData, [idOf(p)], n); return new Int32Array(this._send())[0]; }
  getUniformBlockIndex(p, n) { const i = this._facts(p).blocks.findIndex(b => b[0] === n); return i < 0 ? K.INVALID_INDEX : i; } getActiveUniformBlockName(p, i) { return this._facts(p).blocks[i]?.[0] ?? null; }
  getActiveUniformBlockParameter(p, i, k) {
    const b = this._facts(p).blocks[i]; if (!b) return null;
    if (k === K.UNIFORM_BLOCK_DATA_SIZE) return b[1]; if (k === K.UNIFORM_BLOCK_REFERENCED_BY_VERTEX_SHADER) return !!b[2]; if (k === K.UNIFORM_BLOCK_REFERENCED_BY_FRAGMENT_SHADER) return !!b[3];
    if (k === K.UNIFORM_BLOCK_ACTIVE_UNIFORMS) return b[4].length; if (k === K.UNIFORM_BLOCK_ACTIVE_UNIFORM_INDICES) return new Uint32Array(b[4]); return null;
  }
  getUniformIndices(p, l) { const f = this._facts(p); return Array.from(l, n => f.names.get(n) ?? K.INVALID_INDEX); }
  getActiveUniforms(p, l, k) { const f = this._facts(p), at = { [K.UNIFORM_TYPE]: 2, [K.UNIFORM_SIZE]: 1, [K.UNIFORM_BLOCK_INDEX]: 3, [K.UNIFORM_OFFSET]: 4, [K.UNIFORM_ARRAY_STRIDE]: 5, [K.UNIFORM_MATRIX_STRIDE]: 6 }[k]; return k === K.UNIFORM_IS_ROW_MAJOR ? Array.from(l, () => false) : Array.from(l, i => f.uniforms[i][at]); }
  getIndexedParameter(k, i) { const o = k === K.UNIFORM_BUFFER_BINDING || k === K.TRANSFORM_FEEDBACK_BUFFER_BINDING, v = this._int(OP.indexed, k, i, o ? BUFFER : 0); return o ? this._object(v) : v; }
  getInternalformatParameter(t, format) { return new Int32Array(this._ask(OP.sampleCounts, t, format)); }
  getSamplerParameter(s, k) { return new Float32Array(this._ask(OP.samplerValue, idOf(s), k))[0]; }
  // A question waits for the answer, so a query or a fence is always done when the page looks.
  getQuery() { return null; } getQueryParameter(q, k) { if (k === K.QUERY_RESULT_AVAILABLE) return true; const v = this._int(OP.queryValue, idOf(q)) >>> 0; return v; }
  fenceSync() { return new WebGLSync(); } isSync(s) { return s instanceof WebGLSync; } deleteSync() {} waitSync() {} clientWaitSync() { this._ask(OP.finish); return K.ALREADY_SIGNALED; }
  getSyncParameter(s, k) { return k === K.SYNC_STATUS ? K.SIGNALED : k === K.OBJECT_TYPE ? K.SYNC_FENCE : k === K.SYNC_CONDITION ? K.SYNC_GPU_COMMANDS_COMPLETE : 0; }
}
const hidden = (C, name, value) => Object.defineProperty(C.prototype, name, { value, writable: true, configurable: true });
// Objects: createBuffer, deleteBuffer, isBuffer and so on. An underscore marks what WebGL 1 only gives through an extension.
for (const [kind, name] of [[BUFFER, 'Buffer'], [TEXTURE, 'Texture'], [FRAMEBUFFER, 'Framebuffer'], [RENDERBUFFER, 'Renderbuffer'], [PROGRAM, 'Program'], [SHADER, 'Shader'], [VERTEX_ARRAY, 'VertexArray'], [SAMPLER, 'Sampler'], [QUERY, 'Query'], [FEEDBACK, 'TransformFeedback']]) {
  const C = kind === VERTEX_ARRAY || kind >= SAMPLER ? Calls2 : Calls, make = function () { return this._make(kind); }, drop = function (o) { this._drop(o); }, is = function (o) { return this._is(o, kind); };
  if (kind !== SHADER) hidden(C, 'create' + name, make); hidden(C, 'delete' + name, drop); hidden(C, 'is' + name, is);
  if (kind === VERTEX_ARRAY) { hidden(Calls, '_createVertexArray', make); hidden(Calls, '_deleteVertexArray', drop); hidden(Calls, '_isVertexArray', is); }
}
// The calls that only pass numbers and objects on.
const ONLY_TWO = new Set(['vertexAttribDivisor', 'drawArraysInstanced', 'drawElementsInstanced', 'bindVertexArray']);
for (const { name, takes, two, op } of plain) {
  if (name === 'attachShader' || name === 'detachShader' || name === 'linkProgram') continue;
  const args = [...takes].map((_, i) => 'a' + i), body = [...takes].map((t, i) => t === 'f' ? `F[p + ${i}] = a${i};` : t === 'o' ? `I[p + ${i}] = a${i} ? a${i}._id : 0;` : `I[p + ${i}] = a${i};`).join(' ');
  const f = new Function(...args, `const p = this._call(${op}, ${takes.length}), I = this._i, F = this._f; ${body}`);
  if (name === 'clipControl' || /OES$/.test(name)) { hidden(Calls, '_' + name, f); continue; }
  hidden(two || ONLY_TWO.has(name) ? Calls2 : Calls, name, f); if (ONLY_TWO.has(name)) hidden(Calls, '_' + name, f);
}
// Draws into the canvas itself that wait and that nobody has read. A clear of everything makes them pointless, so they become calls that do nothing.
const also = (C, name, more) => { const was = C.prototype[name]; if (was) hidden(C, name, function (...a) { more.call(this, this._state, ...a); return was.apply(this, a); }); };
// A draw leaves its mark in the depth and the stencil only while their tests are on. One that touches nothing but colors never changes what a later draw does to the other two, so any clear of the colors is enough for it.
const wait = function (s) { if (!s.frame && !s.busy) this._loose.push([this._at, K.COLOR_BUFFER_BIT | (this._attrs.depth && s.near && s.depth ? K.DEPTH_BUFFER_BIT : 0) | (this._attrs.stencil && s.mark ? K.STENCIL_BUFFER_BIT : 0)]); };
for (const C of [Calls, Calls2]) for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', '_drawArraysInstanced', '_drawElementsInstanced']) if (Object.hasOwn(C.prototype, n)) also(C, n, wait);
also(Calls, 'clear', function (s, planes) {
  if (s.frame || s.busy) return;
  const a = this._attrs, has = planes & (K.COLOR_BUFFER_BIT | (a.depth ? K.DEPTH_BUFFER_BIT : 0) | (a.stencil ? K.STENCIL_BUFFER_BIT : 0));
  const wipes = s.cut || s.off ? 0 : has & ((s.color && s.parts ? K.COLOR_BUFFER_BIT : 0) | (s.depth ? K.DEPTH_BUFFER_BIT : 0) | (s.front && s.behind ? K.STENCIL_BUFFER_BIT : 0));
  let touched = 0; for (const [, t] of this._loose) touched |= t;
  const every = !(touched & ~wipes); this._loose = this._loose.filter(([at, t]) => { if (!every && t & ~(wipes & K.COLOR_BUFFER_BIT)) return true; this._i[at] = SKIP; return false; });
  s.wiped = wipes === has && has & K.COLOR_BUFFER_BIT ? this._at : -1; this._loose.push([this._at, has]);
});
// Whatever a clear depends on.
for (const n of ['clearColor', 'clearDepth', 'clearStencil', 'colorMask', 'depthMask', 'stencilMask', 'stencilMaskSeparate', 'enable', 'disable', '_drawBuffers', '_colorMaskiOES']) also(Calls, n, s => { s.wiped = -1; });
also(Calls, 'bindFramebuffer', (s, target, f) => { if (target !== K.READ_FRAMEBUFFER) s.frame = !!f; });
also(Calls, 'deleteFramebuffer', (s, f) => { if (f) s.frame = false; });
const turned = on => (s, what) => { if (what === K.SCISSOR_TEST) s.cut = on; else if (what === K.RASTERIZER_DISCARD) s.off = on; else if (what === K.DEPTH_TEST) s.near = on; else if (what === K.STENCIL_TEST) s.mark = on; };
also(Calls, 'enable', turned(true)); also(Calls, 'disable', turned(false));
also(Calls, 'pixelStorei', (s, what, v) => { if (what === K.UNPACK_PREMULTIPLY_ALPHA_WEBGL) s.multiply = !!v; else if (what === K.UNPACK_FLIP_Y_WEBGL) s.turned = !!v; });
also(Calls, 'colorMask', (s, r, g, b, a) => { s.color = !!(r && g && b && a); }); also(Calls, 'depthMask', (s, on) => { s.depth = !!on; });
const whole = v => (v & 255) === 255;
also(Calls, 'stencilMask', (s, v) => { s.front = s.behind = whole(v); }); also(Calls, 'stencilMaskSeparate', (s, side, v) => { if (side !== K.BACK) s.front = whole(v); if (side !== K.FRONT) s.behind = whole(v); });
also(Calls, '_drawBuffers', (s, l) => { if (!s.frame) s.parts = l[0] === K.BACK; }); also(Calls, '_colorMaskiOES', s => { s.color = false; });
// Whoever reads the canvas needs what was drawn until then, and queries count draws.
const read = function () { this._loose = []; };
for (const n of ['copyTexImage2D', 'copyTexSubImage2D', 'readPixels']) also(Calls, n, read); for (const n of ['copyTexSubImage3D', 'blitFramebuffer', 'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi']) also(Calls2, n, read);
for (const n of ['beginQuery', 'beginTransformFeedback']) also(Calls2, n, s => { s.busy++; }); for (const n of ['endQuery', 'endTransformFeedback']) also(Calls2, n, s => { s.busy--; });
// Many draws in one call are many draws here.
const use = Calls.prototype.useProgram; hidden(Calls, 'useProgram', function (p) { this._program = p; use.call(this, p); });
const each = function (count, draw) { const at = this._program ? this.getUniformLocation(this._program, 'kgl_DrawID') : null; for (let i = 0; i < count; i++) { if (at) this.uniform1i(at, i); draw(i); } if (at) this.uniform1i(at, 0); };
hidden(Calls, '_multiArrays', function (m, f, fo, c, co, n) { each.call(this, n, i => this.drawArrays(m, f[fo + i], c[co + i])); });
hidden(Calls, '_multiElements', function (m, c, co, t, o, oo, n) { each.call(this, n, i => this.drawElements(m, c[co + i], t, o[oo + i])); });
hidden(Calls, '_multiArraysInstanced', function (m, f, fo, c, co, k, ko, n) { each.call(this, n, i => this._drawArraysInstanced(m, f[fo + i], c[co + i], k[ko + i])); });
hidden(Calls, '_multiElementsInstanced', function (m, c, co, t, o, oo, k, ko, n) { each.call(this, n, i => this._drawElementsInstanced(m, c[co + i], t, o[oo + i], k[ko + i])); });
hidden(Calls, '_blendEquationi', function (i, m) { this._blendEquationSeparateiOES(i, m, m); }); hidden(Calls, '_blendFunci', function (i, s, d) { this._blendFuncSeparateiOES(i, s, d, s, d); });
for (let n = 1; n <= 4; n++) for (const [k, t] of [[0, 'f'], [1, 'i'], [2, 'ui']]) {
  const C = k === 2 ? Calls2 : Calls, args = ['x', 'y', 'z', 'w'].slice(0, n), into = k === 0 ? 'F' : 'I';
  hidden(C, `uniform${n}${t}`, new Function('l', ...args, `if (!l) return; const p = this._call(${OP.uniform}, ${4 + n}), I = this._i, F = this._f; I[p] = l._at; I[p + 1] = ${k}; I[p + 2] = ${n}; I[p + 3] = ${n}; ${args.map((a, i) => `${into}[p + ${4 + i}] = ${a};`).join(' ')}`));
  hidden(C, `uniform${n}${t}v`, new Function('l', 'v', 'from = 0', 'count = 0', `if (!l) return; const n = count || v.length - from, p = this._call(${OP.uniform}, 4 + n), I = this._i, T = this._${into.toLowerCase()}; I[p] = l._at; I[p + 1] = ${k}; I[p + 2] = ${n}; I[p + 3] = n; for (let i = 0; i < n; i++) T[p + 4 + i] = v[from + i];`));
}
for (const [c, r] of [[2, 2], [3, 3], [4, 4], [2, 3], [2, 4], [3, 2], [3, 4], [4, 2], [4, 3]])
  hidden(c === r ? Calls : Calls2, `uniformMatrix${c === r ? c : c + 'x' + r}fv`, new Function('l', 'turned', 'v', 'from = 0', 'count = 0', `if (!l) return; const n = count || v.length - from, p = this._call(${OP.uniformMatrix}, 5 + n), I = this._i, F = this._f; I[p] = l._at; I[p + 1] = ${c}; I[p + 2] = ${r}; I[p + 3] = turned; I[p + 4] = n; for (let i = 0; i < n; i++) F[p + 5 + i] = v[from + i];`));

class WebGLRenderingContext extends Calls {}
class WebGL2RenderingContext extends Calls2 {}
const give = (C, values) => { for (const k in values) for (const o of [C, C.prototype]) Object.defineProperty(o, k, { value: values[k], enumerable: true }); };
give(WebGLRenderingContext, ONE); give(WebGL2RenderingContext, K);
const classes = { WebGLRenderingContext, WebGL2RenderingContext, WebGLUniformLocation, WebGLActiveInfo, WebGLShaderPrecisionFormat, WebGLSync, WebGLObject }; for (const C of kinds) if (C) classes[C.name] = C;
// `make` answers null when this machine cannot draw WebGL, as a browser does.
return { classes, make: (canvas, kind, attrs) => { const C = kind === 'webgl2' ? WebGL2RenderingContext : WebGLRenderingContext, x = new C(canvas, kind === 'webgl2' ? 2 : 1, attrs || {}); return x._start() ? x : null; } };
})
