/* Whether a graphics card works out what shaders ask for to the last bit as Chrome's software driver does. Included by card.c.
   Every row of a small picture holds four functions of 256 numbers. Of each function only one sum over all bits is compared with that of the software driver.
   After a change `out/bloodmotion hold -1` prints these sums anew. */
enum { ROWS = 18, VALUES = 256 };
static const char *const FUNCTIONS[ROWS][4] = {
    { "sin", "cos", "tan", "noise" }, { "asin", "acos", "atan", "atan2" }, { "exp", "log", "exp2", "log2" }, { "pow", "sqrt", "inversesqrt", "a quotient" }, { "mod", "fract", "mix", "smoothstep" },
    { "sinh", "cosh", "tanh", "asinh" }, { "acosh", "atanh", "length", "distance" }, { "normalize", "normalize", "normalize", "dot" }, { "cross", "cross", "cross", "radians" },
    { "reflect", "reflect", "reflect", "degrees" }, { "refract", "refract", "refract", "faceforward" }, { "matrix", "matrix", "matrix", "determinant" }, { "inverse", "inverse", "inverse", "inverse of 2 x 2" },
    { "floor", "ceil", "round", "roundEven" }, { "a number out of the range of int", "uint", "a large uint", "a sum of a product" }, { "min", "max", "clamp", "sign" }, { "mediump sin", "mediump exp", "mediump log", "mediump pow" },
    { "dFdx", "dFdy", "fwidth", "dFdx of a product" } };
static const char TRIAL[] = "#version 300 es\nprecision highp float; precision highp int; layout(location = 0) out highp uvec4 o;\n"
    "vec4 row(int k, float x, float y, float z) {\n"
    "  vec3 v = vec3(x, y, z), q = vec3(y, x * .11, .7); mediump float m = x, l = y;\n"
    "  if (k == 0) return vec4(sin(x), cos(x), tan(x), fract(sin(dot(v.xy, vec2(12.9898, 78.233))) * 43758.5453));\n"
    "  if (k == 1) return vec4(asin(fract(x)), acos(fract(x)), atan(x), atan(x, y));\n"
    "  if (k == 2) return vec4(exp(y * .1), log(abs(x)), exp2(y * .1), log2(abs(x)));\n"
    "  if (k == 3) return vec4(pow(abs(x), y * .01), sqrt(abs(x)), inversesqrt(abs(x)), x / y);\n"
    "  if (k == 4) return vec4(mod(x, 3.), fract(x), mix(x, y, .3), smoothstep(-900., 900., x));\n"
    "  if (k == 5) return vec4(sinh(y * .1), cosh(y * .1), tanh(x * .01), asinh(x));\n"
    "  if (k == 6) return vec4(acosh(1. + abs(x)), atanh(fract(x) * .99), length(v), distance(v, q));\n"
    "  if (k == 7) return vec4(normalize(v), dot(v, q));\n"
    "  if (k == 8) return vec4(cross(v, q), radians(x));\n"
    "  if (k == 9) return vec4(reflect(v, normalize(q)), degrees(x));\n"
    "  if (k == 10) return vec4(refract(normalize(v), normalize(q), .7), faceforward(v, q, v).x);\n"
    "  if (k == 11) return vec4(mat3(v, q, v.zxy) * q, determinant(mat3(v, q, v.zxy * .3)));\n"
    "  if (k == 12) return vec4(inverse(mat3(v, q, vec3(1., 2., 3.)))[1], inverse(mat2(x, y, z, 1.))[0].x);\n"
    "  if (k == 13) return vec4(floor(x), ceil(x), round(x), roundEven(floor(x) * .5));\n"
    "  if (k == 14) return vec4(float(int(x * 3e6)), float(uint(abs(x))), float(floatBitsToUint(x)), x * y + z);\n"
    "  if (k == 15) return vec4(min(x, y), max(x, y), clamp(x, -30., 40.), sign(x));\n"
    "  return vec4(sin(m), exp(l * .1), log(abs(m)), pow(abs(m), l * .01));\n"
    "}\n"
    "void main() {\n"
    "  int k = int(gl_FragCoord.y); float n = floor(gl_FragCoord.x) * 1021. + float(k) * 37., x = (n - 131072.) * .01, y = (mod(n * 7919., 262144.) - 131072.) * .003;\n"
    "  vec4 slopes = vec4(dFdx(y), dFdy(y), fwidth(y), dFdx(x * y));\n"
    "  o = floatBitsToUint(k == 17 ? slopes : row(k, x, y, x * .37 + 1.));\n"
    "}";
static const uint32_t SUMS[ROWS][4] = {
    { 0xC2844DCD, 0xC7DE904D, 0xEF15BAD4, 0x044150F4 },
    { 0x74B43663, 0xF2D4C9A6, 0x5BC1F021, 0xA393AB20 },
    { 0x6A4A5F39, 0xDEEE5DD7, 0x7F17ADB5, 0x034B6497 },
    { 0xFC052B08, 0x9323D817, 0x1B62C362, 0x21539AAA },
    { 0x15C7E428, 0x4CD3A51B, 0xA88D7849, 0x9F0A857D },
    { 0x5160558C, 0xBC6357DF, 0x7591A6DA, 0xF695944A },
    { 0x042ED0D4, 0x2BD3550C, 0xD2D9A51F, 0x5B55C542 },
    { 0xFAFA1878, 0xB233ADF5, 0x1027AA93, 0xFBCDAE14 },
    { 0x74EFB7D0, 0x2B3D58B5, 0xC5A17B1F, 0xA25377FF },
    { 0x4F964F99, 0xE0DB9AE1, 0x9DF47D36, 0x0E825B7F },
    { 0x908A4133, 0x38A7A197, 0x8D7C1C28, 0xEB85A177 },
    { 0x38B2C5FA, 0xA0CCB112, 0x22FE2AAA, 0x81CC0074 },
    { 0x828E66FD, 0x3603180E, 0x45D4CB56, 0xDF571E18 },
    { 0xD9275ECA, 0x1B71BAE0, 0x1EB91755, 0x69E33A0D },
    { 0xCE7FB04F, 0x8BE9B492, 0x897AB3BA, 0x4AD8022E },
    { 0x64672BAE, 0x2FEE6D6D, 0x4F9985CB, 0x58B705C5 },
    { 0x890A4C46, 0x05C51C2F, 0x82623FBA, 0x065D04FD },
    { 0xDF970D4D, 0xCDDDAAE9, 0xAD1F69F5, 0x9706F411 } };
/* Draws with the context that is current. Answers how many functions differ, and tells which ones. With `numbers` it prints the sums instead. */
static int trial(int tell, int numbers) {
    GLuint picture, frame, points, p = gl.CreateProgram(); static uint32_t px[ROWS][VALUES][4]; int wrong = 0;
    gl.AttachShader(p, shader(GL_VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}")); gl.AttachShader(p, shader(GL_FRAGMENT_SHADER, TRIAL)); gl.LinkProgram(p);
    gl.GenTextures(1, &picture); gl.BindTexture(GL_TEXTURE_2D, picture); gl.TexStorage2D(GL_TEXTURE_2D, 1, GL_RGBA32UI, VALUES, ROWS);
    gl.GenFramebuffers(1, &frame); gl.BindFramebuffer(GL_FRAMEBUFFER, frame); gl.FramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, picture, 0);
    gl.GenVertexArrays(1, &points); gl.BindVertexArray(points); gl.Viewport(0, 0, VALUES, ROWS); gl.UseProgram(p); gl.DrawArrays(GL_TRIANGLES, 0, 3);
    gl.ReadPixels(0, 0, VALUES, ROWS, GL_RGBA_INTEGER, GL_UNSIGNED_INT, px);
    if (gl.GetError()) return ROWS * 4;
    for (int y = 0; y < ROWS; y++) for (int k = 0; k < 4; k++) {
        uint32_t sum = 2166136261u; for (int x = 0; x < VALUES; x++) for (int b = 0; b < 32; b += 8) sum = (sum ^ (px[y][x][k] >> b & 255)) * 16777619u;
        if (numbers) printf("%s0x%08X%s", k ? ", " : "    { ", sum, k == 3 ? " },\n" : "");
        else if (sum != SUMS[y][k]) { wrong++; if (tell) fprintf(stderr, "the card has other results for %s\n", FUNCTIONS[y][k]); }
    }
    return wrong;
}
