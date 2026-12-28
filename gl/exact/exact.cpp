// Rewrites a shader so that a graphics card works it out to the last bit as Chrome's software driver does. Pages draw noise out of the last digits of a sine, so nothing less will do.
//
// That driver is SwiftShader. What it does with a shader was read in its sources at revision cddb5c91 (ShaderCore.cpp, SpirvShaderGLSLstd450.cpp and SpirvShaderArithmetic.cpp in
// src/Pipeline), as Chrome builds them: with SWIFTSHADER_LEGACY_PRECISION, and with a MulAdd that rounds twice.
// 1. The passes of spirv-opt that it runs, since they bring sums and products into another order.
// 2. Every sum and product gets the mark NoContraction, so that the card rounds after each of them.
// 3. Functions whose formula a card chooses for itself (a sine, a power, a dot product, a quotient) are taken apart into such sums and products.
// 4. The marks for half precision go, because SwiftShader always takes 32 bits, and a slope is the same for all four pixels of a block.
#include <cmath>
#include <cstring>
#include <map>
#include <memory>
#include <mutex>
#include <set>
#include <vector>
#define SPV_ENABLE_UTILITY_CODE
#include <spirv/unified1/GLSL.std.450.h>
#include <spirv/unified1/spirv.hpp>
#include <spirv-tools/optimizer.hpp>
#include "exact.h"

typedef uint32_t Id;
typedef std::vector<uint32_t> Words;
typedef std::vector<Id> Ids;

static uint32_t bits_of(float f) { uint32_t b; memcpy(&b, &f, 4); return b; }
static float float_of(uint32_t b) { float f; memcpy(&f, &b, 4); return f; }
static void put(Words &to, spv::Op op, const Ids &words) { to.push_back(uint32_t(words.size() + 1) << 16 | op); to.insert(to.end(), words.begin(), words.end()); }

// The shader that is being written. `head` is everything before the types, `types` those and the constants and variables, `code` the functions.
struct Shader {
    struct Type { spv::Op op = spv::OpNop; Id of = 0; uint32_t n = 0; };
    Words head, types, code; Id bound = 0, glsl = 0, f32 = 0, i32 = 0, flag = 0; bool slopes = false;
    std::map<Id, Type> type; std::map<Id, Id> type_of; std::map<std::pair<Id, uint32_t>, Id> constants; std::set<Id> half; Ids exact;

    Id make(spv::Op op, Id t, const Ids &of) { Id r = bound++; Ids w = { t, r }; w.insert(w.end(), of.begin(), of.end()); put(code, op, w); return r; }
    // A sum or a product, which the card may not join with another one.
    Id round(spv::Op op, Id a, Id b) { Id r = make(op, f32, { a, b }); exact.push_back(r); return r; }
    Id call(GLSLstd450 f, const Ids &of) { Ids w = { glsl, Id(f) }; w.insert(w.end(), of.begin(), of.end()); return make(spv::OpExtInst, f32, w); }
    Id constant(Id t, uint32_t b) { Id &k = constants[{ t, b }]; if (!k) { k = bound++; put(types, spv::OpConstant, { t, k, b }); } return k; }
    bool floats(Id t) { return t == f32 || (type[t].op == spv::OpTypeVector && type[t].of == f32); }
    bool vector(Id t) { return type[t].op == spv::OpTypeVector; }
    uint32_t size(Id t) { return vector(t) ? type[t].n : 1; }
};
static thread_local Shader *at;

// Values of the shader. Whatever is done to them becomes an instruction, so the formulas below read as they do in SwiftShader.
struct Num { Id id; explicit Num(Id i) : id(i) {} Num(float v) : id(at->constant(at->f32, bits_of(v))) {} Num(double v) : Num(float(v)) {} };
struct Int { Id id; explicit Int(Id i) : id(i) {} };
struct Bool { Id id; explicit Bool(Id i) : id(i) {} };
typedef std::vector<Num> Nums;
static Int whole(uint32_t v) { return Int(at->constant(at->i32, v)); }
static Num operator+(Num a, Num b) { return Num(at->round(spv::OpFAdd, a.id, b.id)); }
static Num operator-(Num a, Num b) { return Num(at->round(spv::OpFSub, a.id, b.id)); }
static Num operator*(Num a, Num b) { return Num(at->round(spv::OpFMul, a.id, b.id)); }
static Num operator-(Num a) { return Num(at->make(spv::OpFNegate, at->f32, { a.id })); }
static Num floor(Num a) { return Num(at->call(GLSLstd450Floor, { a.id })); }
static Num even(Num a) { return Num(at->call(GLSLstd450RoundEven, { a.id })); }
static Num abs(Num a) { return Num(at->call(GLSLstd450FAbs, { a.id })); }
static Int bits(Num a) { return Int(at->make(spv::OpBitcast, at->i32, { a.id })); }
static Num as_num(Int a) { return Num(at->make(spv::OpBitcast, at->f32, { a.id })); }
static Num to_num(Int a) { return Num(at->make(spv::OpConvertSToF, at->f32, { a.id })); }
static Int to_int(Num a) { return Int(at->make(spv::OpConvertFToS, at->i32, { a.id })); }
static Int join(spv::Op op, Int a, Int b) { return Int(at->make(op, at->i32, { a.id, b.id })); }
static Int operator&(Int a, uint32_t b) { return join(spv::OpBitwiseAnd, a, whole(b)); }
static Int operator|(Int a, uint32_t b) { return join(spv::OpBitwiseOr, a, whole(b)); }
static Int operator^(Int a, Int b) { return join(spv::OpBitwiseXor, a, b); }
static Int operator+(Int a, uint32_t b) { return join(spv::OpIAdd, a, whole(b)); }
static Int operator<<(Int a, uint32_t b) { return join(spv::OpShiftLeftLogical, a, whole(b)); }
static Int operator>>(Int a, uint32_t b) { return join(spv::OpShiftRightLogical, a, whole(b)); }
static Bool compare(spv::Op op, Id a, Id b) { return Bool(at->make(op, at->flag, { a, b })); }
static Bool operator<(Num a, Num b) { return compare(spv::OpFOrdLessThan, a.id, b.id); }
static Bool operator>(Num a, Num b) { return compare(spv::OpFOrdGreaterThan, a.id, b.id); }
static Bool operator>=(Num a, Num b) { return compare(spv::OpFOrdGreaterThanEqual, a.id, b.id); }
static Bool operator==(Num a, Num b) { return compare(spv::OpFOrdEqual, a.id, b.id); }
static Bool operator==(Int a, uint32_t b) { return compare(spv::OpIEqual, a.id, whole(b).id); }
static Bool operator&&(Bool a, Bool b) { return compare(spv::OpLogicalAnd, a.id, b.id); }
static Bool operator!(Bool a) { return Bool(at->make(spv::OpLogicalNot, at->flag, { a.id })); }
static Bool is_nan(Num a) { return Bool(at->make(spv::OpIsNan, at->flag, { a.id })); }
static Bool is_inf(Num a) { return Bool(at->make(spv::OpIsInf, at->flag, { a.id })); }
static Num pick(Bool c, Num a, Num b) { return Num(at->make(spv::OpSelect, at->f32, { c.id, a.id, b.id })); }
static Num min(Num a, Num b) { return pick(a < b, a, b); }
static Num max(Num a, Num b) { return pick(a > b, a, b); }
// `x` with its sign turned where `s` is below zero.
static Num turn(Num x, Num s) { return as_num(bits(x) ^ (bits(s) & 0x80000000)); }

// Quotients and roots of a card may be a little off. One step with the rest that a fused product leaves makes them the nearest number, which is what a processor gives by itself.
static bool nearest;
static Num fused(Num a, Num b, Num c) { Id r = at->call(GLSLstd450Fma, { a.id, b.id, c.id }); at->exact.push_back(r); return Num(r); }
static Num operator/(Num a, Num b) {
    Num q(at->round(spv::OpFDiv, a.id, b.id)); if (nearest) return q;
    Num one(at->round(spv::OpFDiv, Num(1.f).id, b.id)), better = fused(fused(-q, b, a), one, q);
    return pick(is_nan(better), q, better);
}
static Num root(Num x) {
    Num s(at->call(GLSLstd450Sqrt, { x.id })); if (nearest) return s;
    Num h(at->round(spv::OpFDiv, Num(.5f).id, s.id)), better = fused(fused(-s, s, x), h, s);
    return pick(is_nan(better), s, better);
}

// a[0] * x^n + a[1] * x^(n-1) + ...
static Num series(std::initializer_list<float> a, Num x) { auto k = a.begin(); Num s(*k); while (++k != a.end()) s = s * x + Num(*k); return s; }
// The same with the products the other way round and the last summand first, as some of SwiftShader's formulas have it. A sum of two does not care, the last bit of a NaN might.
static Num series_from(std::initializer_list<float> a, Num x) { auto k = a.end(); Num s(*--k); while (k != a.begin()) { Num c(*--k); s = c + x * s; } return s; }

static const float PI2 = 1 / (2 * 3.1415926535f), HALF_PI = 1.57079632f;
static Num wave(Num x) {
    double r = std::sqrt(3.); Num z = Num(.25f) - abs(x - even(x)), y = z * z;
    return ((Num((36288 - 20736 * r) / 5) * y + Num(288 * r - 540)) * y + Num((47 - 9 * r) / 5)) * z;
}
static Num sin(Num x) { return wave(x * Num(-PI2) + Num(.25f)); }
static Num cos(Num x) { return wave(x * Num(PI2)); }
static Num exp2(Num x) {
    x = max(min(x, 128.f), float_of(0xC2FDFFFF)); Int i = to_int(even(x - Num(.5f))); Num f = x - to_num(i);
    return as_num((i + 127) << 23) * series({ float_of(0x3AF61905), float_of(0x3C134806), float_of(0x3D64AA23), float_of(0x3E75EAD4), float_of(0x3F31727B), 1.f }, f);
}
static Num log2(Num x) {
    const uint32_t one = 0x3F800000; Int b = bits(x); Num e = (as_num(((b & 0x7F800000) >> 8) | one) - Num(1.4960938f)) * Num(256.f), m = as_num((b & 0x007FFFFF) | one);
    Num p = series({ 9.5428179e-2f, 4.7779095e-1f, 1.9782813e-1f }, m), q = series({ 1.6618466e-2f, 2.0350508e-1f, 2.7382900e-1f, 4.0496687e-2f }, m);
    return pick(b == 0x7F800000, x, e + (m - Num(1.f)) * (p / q));
}
static Num exp(Num x) { return exp2(Num(1.44269504f) * x); }
static Num log(Num x) { return Num(6.93147181e-1f) * log2(x); }
// The arc tangent of 0 to 1.
static Num atan01(Num x) {
    Num y = x * x;
    return x + x * (y * series_from({ -0.3333314528f, 0.1999355085f, -0.1420889944f, 0.1065626393f, -0.0752896400f, 0.0429096138f, -0.0161657367f, 0.0028662257f }, y));
}
static Num atan(Num x) { Num a = abs(x); Bool over = a >= Num(1.f); Num t = atan01(pick(over, Num(1.f) / a, a)); return turn(pick(over, Num(HALF_PI) - t, t), x); }
static Num atan(Num y, Num x) {
    // Into the upper half, the right quarter and the first eighth.
    Bool low = y < Num(0.f); Num x0 = turn(x, y), y0 = abs(y); Bool left = x0 < Num(0.f); Num t = pick(low, -3.14159265f, 0.f) + pick(left, HALF_PI, 0.f);
    Num x1 = pick(left, y0, x0), y1 = pick(left, -x0, y0); Bool steep = y1 >= x1; Num x2 = pick(steep, y1, x1), y2 = pick(steep, x1, y1);
    Bool endless = is_inf(y2); Num a = atan01(y2 / x2), b = pick(steep, Num(HALF_PI) - a, a);
    t = t + pick(endless, 7.85398163e-1f, pick(x2 == Num(0.f), 0.f, b));
    return pick(low && left && steep && !endless, -a, t);
}
static Num acos(Num x) {
    Num a = abs(x), t = Num(HALF_PI) - root(Num(1.f) - a) * series_from({ 1.5707288f, -0.2121144f, 0.0742610f, -0.0187293f }, a);
    return Num(HALF_PI) - turn(t, x);
}
static Num asin_half(Num x) {
    Num a = abs(x), p = series_from({ 1.5707963050f, -0.2145988016f, 0.0889789874f, -0.0501743046f, 0.0308918810f, -0.0170881256f, 0.006700901f, -0.0012624911f }, a);
    return turn(Num(1.5707963268f) - root(Num(1.f) - a) * p, x);
}
// SwiftShader leaves this one to the C library. This is `asinf` of glibc up to 2.40, all numbers were compared. Later ones round to the nearest number.
static Num asin(Num x) {
    const float hi = 1.57079637050628662109375f, lo = -4.37113900018624283e-8f, quarter = 0.785398185253143310546875f;
    Num a = abs(x); Bool small = a < Num(.5f); Num t = pick(small, x * x, (Num(1.f) - a) * Num(.5f));
    Num p = t * series_from({ 1.666675248e-1f, 7.495297643e-2f, 4.547037598e-2f, 2.417951451e-2f, 4.216630880e-2f }, t), s = root(t), s2 = Num(2.f) * s;
    Num end = Num(hi) - (Num(2.f) * (s + s * p) - Num(lo)), w = as_num(bits(s) & 0xFFFFF000), c = (t - w * w) / (s + w);
    Num middle = Num(quarter) - ((s2 * p - (Num(lo) - Num(2.f) * c)) - (Num(quarter) - Num(2.f) * w));
    return pick(small, x + x * p, turn(pick(a >= Num(float_of(0x3F79999A)), end, middle), x));
}
static Num dot(const Nums &a, const Nums &b) { Num d = a[0] * b[0]; for (size_t i = 1; i < a.size(); i++) d = a[i] * b[i] + d; return d; }

// Matrices as SwiftShader writes them down: a, b, c, ... go down the first column, then the second.
static Num determinant(const Nums &m) {
    if (m.size() == 4) return m[0] * m[3] - m[1] * m[2];
    if (m.size() == 9) return m[0] * m[4] * m[8] + m[1] * m[5] * m[6] + m[2] * m[3] * m[7] - m[2] * m[4] * m[6] - m[1] * m[3] * m[8] - m[0] * m[5] * m[7];
    auto rest = [&](int k) { Nums r; for (int row = 1; row < 4; row++) for (int c = 0; c < 4; c++) if (c != k) r.push_back(m[row * 4 + c]); return determinant(r); };
    return m[0] * rest(0) - m[1] * rest(1) + m[2] * rest(2) - m[3] * rest(3);
}
static Nums inverse(const Nums &m) {
    Num s = Num(1.f) / determinant(m);
    if (m.size() == 4) return { s * m[3], -s * m[1], -s * m[2], s * m[0] };
    if (m.size() == 9) {
        Num a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8];
        return { s * (e * i - f * h), s * (c * h - b * i), s * (b * f - c * e), s * (f * g - d * i), s * (a * i - c * g), s * (c * d - a * f), s * (d * h - e * g), s * (b * g - a * h), s * (a * e - b * d) };
    }
    Num a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8], j = m[9], k = m[10], l = m[11], n = m[13], o = m[14], p = m[15], M = m[12];
    Num kplo = k * p - l * o, jpln = j * p - l * n, jokn = j * o - k * n, gpho = g * p - h * o, fphn = f * p - h * n, fogn = f * o - g * n, glhk = g * l - h * k, flhj = f * l - h * j, fkgj = f * k - g * j;
    Num iplm = i * p - l * M, iokm = i * o - k * M, ephm = e * p - h * M, eogm = e * o - g * M, elhi = e * l - h * i, ekgi = e * k - g * i, injm = i * n - j * M, enfm = e * n - f * M, ejfi = e * j - f * i;
    return { s * (f * kplo - g * jpln + h * jokn), s * (-b * kplo + c * jpln - d * jokn), s * (b * gpho - c * fphn + d * fogn), s * (-b * glhk + c * flhj - d * fkgj),
        s * (-e * kplo + g * iplm - h * iokm), s * (a * kplo - c * iplm + d * iokm), s * (-a * gpho + c * ephm - d * eogm), s * (a * glhk - c * elhi + d * ekgi),
        s * (e * jpln - f * iplm + h * injm), s * (-a * jpln + b * iplm - d * injm), s * (a * fphn - b * ephm + d * enfm), s * (-a * flhj + b * elhi - d * ejfi),
        s * (-e * jokn + f * iokm - g * injm), s * (a * jokn - b * iokm + c * injm), s * (-a * fogn + b * eogm - c * enfm), s * (a * fkgj - b * ekgi + c * ejfi) };
}

// The numbers in a value of the shader, and back into one that keeps the name `r` its result had.
static Nums parts(Id v) {
    Id t = at->type_of[v]; if (at->type[t].op == spv::OpTypeMatrix) { Nums l; for (uint32_t c = 0; c < at->type[t].n; c++) for (uint32_t i = 0; i < at->size(at->type[t].of); i++) l.push_back(Num(at->make(spv::OpCompositeExtract, at->f32, { v, c, i }))); return l; }
    if (!at->vector(t)) return { Num(v) };
    Nums l; for (uint32_t i = 0; i < at->size(t); i++) l.push_back(Num(at->make(spv::OpCompositeExtract, at->type[t].of, { v, i }))); return l;
}
static void give(Id t, Id r, const Ids &l) {
    if (at->type[t].op == spv::OpTypeMatrix) {
        Id column = at->type[t].of; uint32_t n = at->size(column); Ids w = { t, r };
        for (uint32_t c = 0; c < at->type[t].n; c++) w.push_back(at->make(spv::OpCompositeConstruct, column, Ids(l.begin() + c * n, l.begin() + (c + 1) * n)));
        put(at->code, spv::OpCompositeConstruct, w);
    } else if (at->vector(t)) { Ids w = { t, r }; w.insert(w.end(), l.begin(), l.end()); put(at->code, spv::OpCompositeConstruct, w); }
    else put(at->code, spv::OpCopyObject, { t, r, l[0] });
}
static void give(Id t, Id r, const Nums &l) { Ids w; for (Num n : l) w.push_back(n.id); give(t, r, w); }

// A function of GLSL. False for those that every card works out exactly, such as `floor`.
static bool function(const uint32_t *w, uint32_t n) {
    Id t = w[1], r = w[2]; bool half = at->half.count(r); std::vector<Nums> a; Nums o;
    if (!at->floats(t) && at->type[t].op != spv::OpTypeMatrix) return false;
    auto operands = [&] { for (uint32_t i = 5; i < n; i++) a.push_back(parts(w[i])); };
    auto each = [&](auto f) { operands(); for (uint32_t i = 0; i < at->size(t); i++) o.push_back(f(a[0][i], a.size() > 1 ? a[1][i] : a[0][i], a.size() > 2 ? a[2][i] : a[0][i])); };
    switch (w[4]) {
    case GLSLstd450Round: put(at->code, spv::OpExtInst, { t, r, w[3], GLSLstd450RoundEven, w[5] }); return true;
    case GLSLstd450Fract: each([](Num x, Num, Num) { return min(x - floor(x), float_of(0x3F7FFFFF)); }); break;
    case GLSLstd450Radians: each([](Num x, Num, Num) { return x * Num(3.141592653589793f / 180.f); }); break;
    case GLSLstd450Degrees: each([](Num x, Num, Num) { return x * Num(180.f / 3.141592653589793f); }); break;
    case GLSLstd450Sin: each([](Num x, Num, Num) { return sin(x); }); break;
    case GLSLstd450Cos: each([](Num x, Num, Num) { return cos(x); }); break;
    case GLSLstd450Tan: each([](Num x, Num, Num) { return sin(x) / cos(x); }); break;
    case GLSLstd450Asin: each([&](Num x, Num, Num) { return half ? asin_half(x) : asin(x); }); break;
    case GLSLstd450Acos: each([](Num x, Num, Num) { return acos(x); }); break;
    case GLSLstd450Atan: each([](Num x, Num, Num) { return atan(x); }); break;
    case GLSLstd450Atan2: each([](Num y, Num x, Num) { return atan(y, x); }); break;
    case GLSLstd450Sinh: each([](Num x, Num, Num) { return (exp(x) - exp(-x)) * Num(.5f); }); break;
    case GLSLstd450Cosh: each([](Num x, Num, Num) { return (exp(x) + exp(-x)) * Num(.5f); }); break;
    case GLSLstd450Tanh: each([](Num x, Num, Num) { Num p = exp(x), q = exp(-x); return (p - q) / (p + q); }); break;
    case GLSLstd450Asinh: each([](Num x, Num, Num) { return log(x + root(x * x + Num(1.f))); }); break;
    case GLSLstd450Acosh: each([](Num x, Num, Num) { return log(x + root(x + Num(1.f)) * root(x - Num(1.f))); }); break;
    case GLSLstd450Atanh: each([](Num x, Num, Num) { return log((Num(1.f) + x) / (Num(1.f) - x)) * Num(.5f); }); break;
    case GLSLstd450Pow: each([](Num x, Num y, Num) { return exp2(log2(x) * y); }); break;
    case GLSLstd450Exp: each([](Num x, Num, Num) { return exp(x); }); break;
    case GLSLstd450Log: each([](Num x, Num, Num) { return log(x); }); break;
    case GLSLstd450Exp2: each([](Num x, Num, Num) { return exp2(x); }); break;
    case GLSLstd450Log2: each([](Num x, Num, Num) { return log2(x); }); break;
    case GLSLstd450Sqrt: each([](Num x, Num, Num) { return root(x); }); break;
    // For half precision SwiftShader takes an estimate here, which every maker of processors has his own of.
    case GLSLstd450InverseSqrt: each([](Num x, Num, Num) { return Num(1.f) / root(x); }); break;
    case GLSLstd450FMin: each([](Num x, Num y, Num) { return min(x, y); }); break;
    case GLSLstd450FMax: each([](Num x, Num y, Num) { return max(x, y); }); break;
    case GLSLstd450FClamp: each([](Num x, Num y, Num z) { return min(max(x, y), z); }); break;
    case GLSLstd450FMix: each([](Num x, Num y, Num z) { return z * (y - x) + x; }); break;
    case GLSLstd450Step: each([](Num edge, Num x, Num) { return pick(x >= edge, 1.f, 0.f); }); break;
    case GLSLstd450FSign: each([](Num x, Num, Num) { return pick(x < Num(0.f), -1.f, pick(x > Num(0.f), 1.f, 0.f)); }); break;
    case GLSLstd450Fma: each([](Num x, Num y, Num z) { return x * y + z; }); break;
    case GLSLstd450SmoothStep: each([](Num x, Num y, Num z) { Num s = min(max((z - x) / (y - x), 0.f), 1.f); return s * s * (Num(3.f) - Num(2.f) * s); }); break;
    case GLSLstd450Length: operands(); o = { root(dot(a[0], a[0])) }; break;
    case GLSLstd450Distance: { operands(); Nums d; for (size_t i = 0; i < a[0].size(); i++) d.push_back(a[0][i] - a[1][i]); o = { root(dot(d, d)) }; break; }
    case GLSLstd450Normalize: { operands(); Num l = Num(1.f) / root(dot(a[0], a[0])); for (Num x : a[0]) o.push_back(l * x); break; }
    case GLSLstd450Cross: operands(); for (int i = 0; i < 3; i++) { int p = (i + 1) % 3, q = (i + 2) % 3; o.push_back(a[0][p] * a[1][q] - a[1][p] * a[0][q]); } break;
    case GLSLstd450Reflect: { operands(); Num d = Num(2.f) * dot(a[0], a[1]); for (size_t i = 0; i < a[0].size(); i++) o.push_back(a[0][i] - d * a[1][i]); break; }
    case GLSLstd450Refract: {
        operands(); Num e = a[2][0], d = dot(a[0], a[1]), k = Num(1.f) - e * e * (Num(1.f) - d * d), s = e * d + root(k); Bool goes = k >= Num(0.f);
        for (size_t i = 0; i < a[0].size(); i++) o.push_back(pick(goes, e * a[0][i] - s * a[1][i], 0.f));
        break;
    }
    case GLSLstd450FaceForward: { operands(); Bool away = dot(a[1], a[2]) < Num(0.f); for (Num x : a[0]) o.push_back(pick(away, x, -x)); break; }
    case GLSLstd450Determinant: operands(); o = { determinant(a[0]) }; break;
    case GLSLstd450MatrixInverse: operands(); o = inverse(a[0]); break;
    default: return false;
    }
    give(t, r, o);
    return true;
}
// An instruction that is no function. False for those that stay as they are.
static bool operation(const uint32_t *w, uint32_t n) {
    if (n < 4) return false;
    spv::Op op = spv::Op(w[0] & 0xFFFF); Id t = w[1], r = w[2]; Nums o;
    switch (op) {
    case spv::OpFAdd: case spv::OpFSub: case spv::OpFMul: case spv::OpVectorTimesScalar: case spv::OpMatrixTimesScalar: case spv::OpOuterProduct: at->exact.push_back(r); return false;
    case spv::OpDot: o = { dot(parts(w[3]), parts(w[4])) }; break;
    case spv::OpFDiv: case spv::OpFMod: {
        if (!at->floats(t)) return false;
        Nums a = parts(w[3]), b = parts(w[4]); for (size_t i = 0; i < a.size(); i++) { Num q = a[i] / b[i]; o.push_back(op == spv::OpFDiv ? q : a[i] - b[i] * floor(q)); }
        break;
    }
    // Out of range, and for what is no number, a processor answers with the lowest one.
    case spv::OpConvertFToS: {
        if (at->type[at->vector(t) ? at->type[t].of : t].op != spv::OpTypeInt || !at->floats(at->type_of[w[3]])) return false;
        Id one = at->vector(t) ? at->type[t].of : t; Ids l; for (Num x : parts(w[3])) l.push_back(at->make(spv::OpSelect, one, { (x < Num(2147483648.f)).id, at->make(spv::OpConvertFToS, one, { x.id }), at->constant(one, 0x80000000) }));
        give(t, r, l); return true;
    }
    // In two halves, each rounded.
    case spv::OpConvertUToF:
        if (!at->floats(t)) return false;
        for (Num x : parts(w[3])) { Int u(at->make(spv::OpBitcast, at->i32, { x.id })); o.push_back(to_num(u & 0x7FFFFFFF) + pick((u & 0x80000000) == 0, 0.f, 2147483648.f)); }
        break;
    // Rows and columns of matrices: the first product, then one more after the other.
    case spv::OpMatrixTimesVector: {
        Nums m = parts(w[3]), v = parts(w[4]); size_t rows = at->size(t); for (size_t i = 0; i < rows; i++) { Num s = m[i] * v[0]; for (size_t c = 1; c < v.size(); c++) s = m[c * rows + i] * v[c] + s; o.push_back(s); }
        break;
    }
    case spv::OpVectorTimesMatrix: {
        Nums v = parts(w[3]), m = parts(w[4]); for (size_t c = 0; c < at->size(t); c++) o.push_back(dot(v, Nums(m.begin() + c * v.size(), m.begin() + (c + 1) * v.size())));
        break;
    }
    case spv::OpMatrixTimesMatrix: {
        Nums a = parts(w[3]), b = parts(w[4]); size_t rows = at->size(at->type[t].of), cols = at->type[t].n, inner = b.size() / cols;
        for (size_t c = 0; c < cols; c++) for (size_t i = 0; i < rows; i++) { Num s = a[i] * b[c * inner]; for (size_t k = 1; k < inner; k++) s = a[k * rows + i] * b[c * inner + k] + s; o.push_back(s); }
        break;
    }
    case spv::OpDPdx: case spv::OpDPdy: case spv::OpFwidth: at->slopes = true; put(at->code, op == spv::OpDPdx ? spv::OpDPdxCoarse : op == spv::OpDPdy ? spv::OpDPdyCoarse : spv::OpFwidthCoarse, { t, r, w[3] }); return true;
    default: return false;
    }
    give(t, r, o);
    return true;
}

static bool rewrite(const Words &in, Words &out) {
    Shader s; at = &s; size_t n = in.size(), first_type = 0, first_function = 0;
    if (n < 5 || in[0] != spv::MagicNumber) return false;
    s.bound = in[3];
    for (size_t i = 5; i < n; i += in[i] >> 16) {
        uint32_t size = in[i] >> 16, op = in[i] & 0xFFFF; if (!size || i + size > n) return false;
        if (!first_type && op >= spv::OpTypeVoid && op <= spv::OpTypeForwardPointer) first_type = i;
        if (op == spv::OpFunction && !first_function) first_function = i;
        bool result, typed; spv::HasResultAndType(spv::Op(op), &result, &typed); if (result && typed) s.type_of[in[i + 2]] = in[i + 1];
    }
    if (!first_type || !first_function) return false;
    size_t imports = 0;
    for (size_t i = 5; i < first_type; i += in[i] >> 16) {
        const uint32_t *w = &in[i]; uint32_t size = w[0] >> 16, op = w[0] & 0xFFFF;
        if (op == spv::OpDecorate && w[2] == spv::DecorationRelaxedPrecision) { s.half.insert(w[1]); continue; }
        if (op == spv::OpMemberDecorate && w[3] == spv::DecorationRelaxedPrecision) continue;
        if (op == spv::OpExtInstImport && !strcmp((const char *)(w + 2), "GLSL.std.450")) s.glsl = w[1];
        s.head.insert(s.head.end(), w, w + size); if (op == spv::OpCapability || op == spv::OpExtension || op == spv::OpExtInstImport) imports = s.head.size();
    }
    for (size_t i = first_type; i < first_function; i += in[i] >> 16) {
        const uint32_t *w = &in[i]; spv::Op op = spv::Op(w[0] & 0xFFFF); s.types.insert(s.types.end(), w, w + (w[0] >> 16));
        if (op == spv::OpTypeFloat || op == spv::OpTypeInt || op == spv::OpTypeBool) s.type[w[1]].op = op;
        if (op == spv::OpTypeVector || op == spv::OpTypeMatrix) s.type[w[1]] = { op, w[2], w[3] };
        if (op == spv::OpTypeFloat && w[2] == 32) s.f32 = w[1];
        if (op == spv::OpTypeInt && w[2] == 32 && w[3]) s.i32 = w[1];
        if (op == spv::OpTypeBool) s.flag = w[1];
    }
    if (!s.f32) return false;
    if (!s.i32) { s.i32 = s.bound++; put(s.types, spv::OpTypeInt, { s.i32, 32, 1 }); }
    if (!s.flag) { s.flag = s.bound++; put(s.types, spv::OpTypeBool, { s.flag }); }
    if (!s.glsl) { s.glsl = s.bound++; Words w; uint32_t name[4] = { 0 }; memcpy(name, "GLSL.std.450", 12); put(w, spv::OpExtInstImport, { s.glsl, name[0], name[1], name[2], name[3] }); s.head.insert(s.head.begin() + imports, w.begin(), w.end()); }
    for (size_t i = first_function; i < n; i += in[i] >> 16) {
        const uint32_t *w = &in[i]; uint32_t size = w[0] >> 16;
        if ((w[0] & 0xFFFF) == spv::OpExtInst ? w[3] == s.glsl && function(w, size) : operation(w, size)) continue;
        s.code.insert(s.code.end(), w, w + size);
    }
    out.assign(in.begin(), in.begin() + 5); out[3] = s.bound;
    if (s.slopes) put(out, spv::OpCapability, { spv::CapabilityDerivativeControl });
    out.insert(out.end(), s.head.begin(), s.head.end()); for (Id r : s.exact) put(out, spv::OpDecorate, { r, spv::DecorationNoContraction });
    out.insert(out.end(), s.types.begin(), s.types.end()); out.insert(out.end(), s.code.begin(), s.code.end());
    return true;
}

// The same few shaders come again with every copy of a page.
static std::mutex gate; static std::map<Words, std::shared_ptr<Words>> known;
const uint32_t *exact_shader(const uint32_t *code, size_t *n, int by_itself) {
    Words in(code, code + *n), short_form; std::shared_ptr<Words> out; nearest = by_itself;
    { std::lock_guard<std::mutex> hold(gate); auto k = known.find(in); if (k != known.end()) out = k->second; }
    if (!out) {
        spvtools::Optimizer passes(SPV_ENV_VULKAN_1_1); spvtools::OptimizerOptions how; how.set_run_validator(false);
        // Names of the inputs and outputs that this half of a program has no use for stay, as the card compares them with those of the other half.
        passes.RegisterPass(spvtools::CreateRemoveDontInlinePass()); passes.RegisterPerformancePasses(true);
        if (!passes.Run(in.data(), in.size(), &short_form, how) || short_form.size() < 5) short_form = in;
        out = std::make_shared<Words>(); if (!rewrite(short_form, *out)) *out = in;
        std::lock_guard<std::mutex> hold(gate); out = known.emplace(in, out).first->second;
    }
    *n = out->size(); return out->data();
}
