#!/bin/sh
# Nová verzia appiek: zapíše číslo verzie do version.json a do <meta name="lp-version"> v appkách.
# Otvorené appky (aj tie z plochy) sa podľa toho samy obnovia. Spustiť pred každým pushom naostro.
set -e
cd "$(dirname "$0")/.."
V=$(date -u +%Y%m%d%H%M)
printf '{"v":"%s"}\n' "$V" > version.json
for f in index.html ucet.html app.html veduci/index.html restauracia.html; do
  sed -i "s#<meta name=\"lp-version\" content=\"[^\"]*\">#<meta name=\"lp-version\" content=\"$V\">#" "$f"
done
echo "verzia $V"
