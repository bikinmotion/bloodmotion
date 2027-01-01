#!/bin/sh
# Turns prelude.js into a Blood constant. Run it after every change to prelude.js. The HyperFrames runtime for color grading becomes one too.
cd "$(dirname "$0")"
python3 -I -X utf8 - <<'P'
import json
chrome = json.load(open('chrome.json')); listed, first, passed = (chrome.pop(k) for k in ('listed', 'first', 'passed'))
esc = lambda t: t.replace('\\', '\\\\').replace('"', '\\"').replace('$', '$$').replace('\n', '\\n').replace('\t', '\\t').replace('\r', '')
open('prelude.blood', 'w').write('namespace kilat.dom\n\n/// Made by build.sh from prelude.js.\npub const PRELUDE: str = "' + esc(open('prelude.js').read()) + '"\n\n/// Made by build.sh from web.sh.\npub const FETCH: str = "' + esc(open('web.sh').read()) + '"\n\n/// Made by build.sh from chrome.json: every property that Chrome knows, what it starts with, and `l` for those that `getComputedStyle` lists, in its order, and `p` for those that are handed down.\npub const CHROME_PROPS: str = "' + esc('\n' + ''.join(k + '\t' + first[k] + '\t' + 'l' * (k in listed) + 'p' * (k in passed) + '\n' for k in listed + [k for k in chrome['css'] if k not in listed])) + '"\n')
# How HyperFrames moves a timeline: its own functions, lifted out of the runtime.
run = open('../hf/runtime.js').read()
a, z = run.index('var V9="__hfPageProgress"'), run.index('var Ta=()=>window.gsap;')
seek = '\n(()=>{' + run[a:z] + 'globalThis.__seek={stamp:rN,to:Bo,settle:Wo,span:Q9,share:e7};})();\n'
# They ask a timeline for all it holds again and again. What they work out from that is kept while nothing in it is added, removed, moved or made longer.
for a, b in (('function SN(e){return(e.getChildren?.(!0,!0,!0)??[]).filter(EN)}', 'function SN(e){return __still(e.__of??e,"SN",()=>(e.getChildren?.(!0,!0,!0)??[]).filter(EN))}'),
             ('if(!t.version)return dN(e,t);', 'if(!t.version)return __still(e.__of??e,"dN",()=>dN(e,t),t.owner);'),
             ('function hN(e){return e.getChildren?.(!0,!0,!1)??[]}', 'function hN(e){return __still(e.__of??e,"hN",()=>e.getChildren?.(!0,!0,!1)??[])}'),
             ('let r=e.getChildren?.(!1,!0,!0)??[],o=d7(', 'let r=__kids(e),o=d7('),
             ('t._first?[t._first]:[]:e.getChildren?.(!1,!0,!0)??[],', 't._first?[t._first]:[]:__kids(e),'),
             ('_S(e.getChildren?.(!1,!0,!0)??[],o,wa)', '_S(__kids(e),o,wa)'),
             ('fN(e.getChildren?.(!1,!0,!0)??[])', 'fN(__kids(e))'),
             ('vS({totalTime:e.totalTime.bind(e),totalDuration:e.totalDuration?.bind(e),getChildren:e.getChildren?.bind(e)},t,n)}', 'vS({__of:e,totalTime:e.totalTime.bind(e),totalDuration:e.totalDuration?.bind(e),getChildren:e.getChildren?.bind(e)},t,n)}')):
    assert seek.count(a) == 1, a
    seek = seek.replace(a, b)
seek = open('../hf/still.js').read() + seek
# What it does to a page when it starts: edits of the Studio, variables, texts and files bound to them, and its own eases. Also its own functions. Reporting and color grading stay outside.
def part(a, b):
    assert run.count(a) == 1 and run.count(b) >= 1, a
    i = run.index(a); return run[i:run.index(b, i)]
seek += ('\n(()=>{const An=()=>{},z=An,RB=An,Ae=e=>e?.nodeType===1,we=e=>Ae(e)&&!e._svg,ut=Ae,Pe=e=>e.getAttribute("src");' + part('function Ug(e){', 'function gse(e)') + part('var wx="data-hf-edit-base-x"', 'var FI=') + part('function Dne(e){', 'function lg(e,t,n,r)')
    + part('var LB=new Set(["img","video","audio","source"])', 'var av=5e3;') + part('var jme=', 'var Dh="first-frame"') + 'globalThis.__start={edits:Ju,bind:qg,words:Kg,vars:sH,css:Pa,eases:M3};})();\n')
# The grading draws once a frame, not once when it looks for what to grade and once more after that: see frame() in prelude.js.
gt = 'function Gt(e){if(e.destroyed||e.contextLost)return!1;'
assert run.count(gt) == 1
graded = run.replace(gt, 'function Gt(e){if(e.destroyed||e.contextLost||globalThis.__looks)return!1;')
open('grading.blood', 'w').write('namespace kilat.dom\n\n/// Made by build.sh from hf/runtime.js.\npub const GRADING: str = "' + esc(graded) + '"\n\n/// Made by build.sh from hf/queue.js and the seek functions of hf/runtime.js.\npub const QUEUE: str = "' + esc(open('../hf/queue.js').read() + seek) + '"\n')
# The report of what a page asks for in vain. What the engine reads is taken from the code itself: the first words of the match arms in the functions that take a declaration, and every quoted name for tags and filter steps.
import re, json, glob, os
src = {f: open(f).read() for f in glob.glob('*.blood') if f not in ('prelude.blood', 'grading.blood', 'audit.blood', 'known.blood')}
def body(f, name):
    t = src[f]; a = re.search(r'^(?:pub |priv )?fn ' + re.escape(name) + r'\b.*\{$', t, re.M); return t[a.end():t.index('\n}\n', a.end())]
props = set()
for f, name in (('style.blood', 'apply_early'), ('style.blood', 'apply'), ('style.blood', 'apply_text')):
    for l in body(f, name).split('\n'):
        m = re.match(r'^\s{8}((?:"[\w-]+"(?: \| )?)+) =>', l)
        if m: props |= set(re.findall(r'"([\w-]+)"', m[1]))
props |= set(re.findall(r'"([\w-]+)"', body('cascade.blood', 'is_svg_prop')))
for l in body('style.blood', 'put_back').split('\n'):
    m = re.match(r'^\s{4,12}((?:"[\w-]+"(?: \| )?)+) =>', l)
    if m: props |= {p + w for w in re.findall(r'"([\w-]+)"', m[1]) for p in ('background-', 'mask-', '-webkit-mask-')}
words = set(); 
for f, t in src.items(): words |= set(re.findall(r'"(-?[A-Za-z][\w-]{0,40})"', re.sub(r'priv const DESCRIPTORS.*', '', t)))
tags = set(); [tags.update(re.findall(r'"([A-Za-z]\w{0,30})"', t)) for f, t in src.items() if f not in ('tree.blood', 'page.blood')]  # the parser and the scripts name tags that nothing draws
report = "((KNOWN" + open('audit.js').read().split('\n(KNOWN', 1)[1].rstrip() + ')(' + json.dumps({'hooks': [h for h in ('hf-seek', '__hfLottie', '__hfAnime', '__hfThreeTime', '__hfTypegpuTime', '__hfMaplibre', '__hfMapbox', '__hfLeaflet', '__hfGoogleMaps', '__hfHoldScenes', '__hfSwapScenes', 'data-vfx-chain') if h not in open('prelude.js').read()], 'props': sorted(props), 'words': sorted(words), 'tags': sorted(tags)}) + ',' + json.dumps(chrome) + ',globalThis);'
open('audit.blood', 'w').write('namespace kilat.dom\n\n/// Made by build.sh from audit.js, chrome.json and the engine itself.\npub const AUDIT: str = "' + esc(report) + '"\n')
# The scripts of the command line: variables, check and snapshot.
judge = open('../hf/judge.js').read(); names = sorted(set(re.findall(r'^function (\w+)\(', judge, re.M)))
look = open('../app/check.js').read(); look = look[look.index('\n(G, AUDIT)') + 1:].rstrip().replace('const J = JUDGE;', 'const J = (() => {\n' + judge + '\nreturn { ' + ', '.join(names) + ' };\n})();')
# Whether an element has words of its own is asked before whether it can be seen: that is cheap to tell, and most elements have none.
audits = open('../hf/audit.js').read(); a, b = '!isVisibleElement(element)', '!hasOwnTextCandidate(element, true)'
assert audits.count(f'if ({a} || {b}) return false;') == 1
audits = audits.replace(f'if ({a} || {b}) return false;', f'if ({b} || {a}) return false;')
open('../app/scripts.blood', 'w').write('namespace kilat.app\n\n/// Made by dom/build.sh from app/check.js and hf/judge.js.\npub const LOOK: str = "' + esc(look) + '"\n\n/// Made by dom/build.sh from hf/audit.js: a script as the text of a script.\npub const AUDITS: str = "' + esc(json.dumps(audits)) + '"\n\n/// Made by dom/build.sh from app/vars.js.\npub const VARS: str = "' + esc(open('../app/vars.js').read()) + '"\n')
if os.environ.get('SCRIPTS'): open('../out/look.js', 'w').write(look); open('../out/audit.js', 'w').write(report)
P
