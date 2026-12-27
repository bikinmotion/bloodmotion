"""symbols.py [family...]: adds to the font pack what Google's fonts have beyond the letters of its stylesheets: arrows, mathematical signs, shapes, marks.
HyperFrames asks Google for the letters of the page, so those come from the family too. Run it with fonttools and brotli after tools/fonts.mjs made the pack anew."""
import concurrent.futures as cf, io, os, re, subprocess, sys, urllib.parse
from fontTools.ttLib import TTFont
PACK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../fonts")
NAMES = {"eb-garamond": "EB Garamond", "ibm-plex-mono": "IBM Plex Mono", "jetbrains-mono": "JetBrains Mono"}
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36"
WEIGHTS = "ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,700"
BLOCKS = [(0x2070, 0x21ff), (0x2200, 0x22ff), (0x2300, 0x23ff), (0x2460, 0x24ff), (0x2500, 0x25ff), (0x2600, 0x26ff), (0x2700, 0x27ff), (0x2900, 0x29ff), (0x2a00, 0x2aff), (0x2b00, 0x2bff), (0x2e00, 0x2e5f), (0xa700, 0xa7ff), (0xfb00, 0xfb06), (0x02b0, 0x036f), (0x1ab0, 0x1aff), (0x1dc0, 0x1dff)]
def get(url):
    p = subprocess.run(["curl", "-s", "-m", "60", "--retry", "3", "-A", UA, "-w", "%{http_code}", "--", url], capture_output=True); return (p.stdout[:-3], p.stdout[-3:] == b"200")
def faces(name, text):
    css, ok = get(f"https://fonts.googleapis.com/css2?family={urllib.parse.quote(name)}:{WEIGHTS}&text={urllib.parse.quote(text, safe='')}")
    return [(m[1], int(m[2]), m[3]) for m in re.finditer(r"font-style:\s*(\w+);\s*font-weight:\s*(\d+);\s*(?:font-stretch:[^;]*;\s*)?src:\s*url\(([^)]+)\)", css.decode())] if ok else []
def ranges(cps):
    out = []; cps = sorted(cps)
    for c in cps:
        if out and out[-1][1] == c - 1: out[-1][1] = c
        else: out.append([c, c])
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in out)
def chunks(l, n): return [l[i:i + n] for i in range(0, len(l), n)]
def one(slug):
    d = f"{PACK}/{slug}"; css = open(f"{d}/faces.css").read(); name = NAMES.get(slug) or slug.replace("-", " ").title(); css = "".join(l for l in css.splitlines(True) if "/* symbols */" not in l)
    held = set(); [held.update(range(int(a, 16), int(b or a, 16) + 1)) for a, b in re.findall(r"U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?", css)]
    ask = [c for a, b in BLOCKS for c in range(a, b + 1) if c not in held]; has = set()
    for part in chunks(ask, 180):
        f = faces(name, "".join(map(chr, part)))
        if not f: continue
        url = next((u for s, w, u in f if s == "normal" and w == 400), f[0][2]); body, ok = get(url)
        if ok: has |= set(TTFont(io.BytesIO(body)).getBestCmap() or {}) & set(part)
    n = 0; size = 0; new = []
    for part in chunks(sorted(has), 180):
        groups = {}
        for s, w, u in faces(name, "".join(map(chr, part))): groups.setdefault((s, u), []).append(w)
        for (s, u), w in groups.items():
            body, ok = get(u)
            if not ok: sys.exit(f"{name}: {u} failed")
            open(f"{d}/s{n}.woff2", "wb").write(body); size += len(body)
            new.append(f'@font-face {{ font-family: "$NAME"; src: url("s{n}.woff2") format("woff2"); font-style: {s}; font-weight: {min(w)}{f" {max(w)}" if len(w) > 1 else ""}; font-display: block; unicode-range: {ranges(part)}; }} /* symbols */\n'); n += 1
    open(f"{d}/faces.css", "w").write("".join(new) + css)
    return f"{slug}: {len(has)} signs, {n} files, {size // 1024} KB"
if __name__ == "__main__":
    all = sys.argv[1:] or sorted(x for x in os.listdir(PACK) if os.path.isdir(f"{PACK}/{x}"))
    with cf.ThreadPoolExecutor(4) as ex:
        for r in ex.map(one, all): print(r, flush=True)
