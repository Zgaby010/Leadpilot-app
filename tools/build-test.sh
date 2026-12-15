#!/bin/sh
# Postaví testovaciu kópiu appiek do priečinka test/ (https://zgaby010.github.io/Leadpilot-app/test/).
# Kópia beží na testovacej databáze „LeadPilot test“ (dwthyhgwpcqrsyrshini), nie na ostrej.
# Postup pri novej funkcii: zmena v koreňových súboroch -> sh tools/build-test.sh -> commitnúť LEN test/
# -> vyskúšať na /test/ -> keď je OK, commitnúť aj koreňové súbory (ide naostro).
set -e
cd "$(dirname "$0")/.."
rm -rf test && mkdir test
for f in *; do
  case "$f" in test|tools|README.md|mudandmountains) continue ;; esac
  cp -R "$f" test/
done
python3 - <<'PY'
import os, re
REPL = [("cxgjwxajmnbvmojefxqz", "dwthyhgwpcqrsyrshini"),
        ("sb_publishable_oocCH072f57H76x0hSc64w_GZfKKfvB", "sb_publishable_t9AN0UpH2InYXzwVEu0jmw_9C14DZm4"),
        ("zgaby010.github.io/Leadpilot-app/", "zgaby010.github.io/Leadpilot-app/test/"),
        ("storageKey: 'lp-veduci-auth'", "storageKey: 'lp-veduci-auth-test'")]
BADGE = ('<div id="lp-test-badge" style="position:fixed;left:50%;transform:translateX(-50%);'
         'bottom:calc(6px + env(safe-area-inset-bottom));z-index:2147483647;background:#e11d48;color:#fff;'
         'font:700 11px/1 system-ui,sans-serif;letter-spacing:.06em;padding:5px 9px;border-radius:99px;'
         'pointer-events:none;opacity:.9">TEST · testovacia databáza</div>')
import time
TV = "t" + time.strftime("%Y%m%d%H%M%S", time.gmtime())
open("test/version.json", "w").write('{"v":"%s"}\n' % TV)
n = 0
for root, _, files in os.walk("test"):
    for name in files:
        p = os.path.join(root, name)
        if not name.endswith((".html", ".js", ".webmanifest")): continue
        s = open(p, encoding="utf-8").read()
        for a, b in REPL: s = s.replace(a, b)
        s = re.sub(r'<meta name="lp-version" content="[^"]*">', '<meta name="lp-version" content="%s">' % TV, s)
        if name.endswith(".html") and "lp-test-badge" not in s: s = s.replace("</body>", BADGE + "</body>", 1)
        if name.endswith(".webmanifest"):
            s = re.sub(r'"name":\s*"', '"name": "TEST ', s); s = re.sub(r'"short_name":\s*"', '"short_name": "T·', s)
        open(p, "w", encoding="utf-8").write(s); n += 1
print("test/ hotové, upravených súborov:", n)
PY
