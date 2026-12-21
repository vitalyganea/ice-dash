#!/bin/bash
# tools/split/samepix.sh — the same pictures before and after a move (17 Dec 2026, SYSTEMS row 263).
# Every creature in every look, every portrait and pose, every comic panel, the hints and
# eleven seeded runs (Freeride, the Avalanche, gifts, low effects and Off), drawn with
# Math.random and the clocks fixed, each picture hashed:
#   tools/split/samepix.sh <a checkout> <port> <out.json>     draw one
#   tools/split/samepix.sh cmp <before.json> <after.json>    the same, or which differ
# Take the "before" from a clean copy (git archive <ref> | tar -x -C <dir>).
set -eu
H=$(cd "$(dirname "$0")" && pwd)
if [ "$1" = cmp ]; then
  python3 -c "
import json,sys
A=json.load(open(sys.argv[1])); B=json.load(open(sys.argv[2])); a=A['out']; b=B['out']
d=[k for k in a if a[k]!=b.get(k)]
print('errors', A['errs'][:3], B['errs'][:3])
print(len(a), len(b), 'IDENTICAL' if not d and len(a)==len(b) and not B['errs'] else 'DIFFERENT %d: %s' % (len(d), d[:10]))
sys.exit(0 if not d and len(a)==len(b) and not B['errs'] else 1)" "$2" "$3"; exit
fi
D=$1; P=$2; O=$3
node "$H/mkpix.js" "$D"
python3 -m http.server "$P" --bind 127.0.0.1 --directory "$D" >/dev/null 2>&1 & S=$!
sleep 1
PROF=$(mktemp -d)
timeout 180 google-chrome --headless=new --disable-gpu --mute-audio --no-first-run --user-data-dir="$PROF" --window-size=800,600 \
  --virtual-time-budget=60000 --dump-dom "http://127.0.0.1:$P/pix.html" 2>/dev/null |
  python3 -c "import sys,re,html; m=re.search(r'<pre id=\"pixout\">(.*?)</pre>', sys.stdin.read(), re.S); print(html.unescape(m.group(1)) if m else '{\"none\":1}')" > "$O"
kill $S; rm -rf "$PROF" "$D/pix.html"
python3 -c "import json;d=json.load(open('$O'));print('pictures',d.get('n'),'errors',len(d.get('errs',[])), d.get('errs',[])[:5])"
