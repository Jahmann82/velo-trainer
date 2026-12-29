#!/usr/bin/env bash
# Velo-Trainer veröffentlichen.
#   ./deploy.sh                  baut pages-repo/ und pusht auf GitHub Pages (braucht: gh auth login)
#   ./deploy.sh --build-only     baut nur pages-repo/ + velo-trainer-pages.zip zum Hochladen (ohne gh)
#   ./deploy.sh [--build-only] owner/repo
set -eo pipefail
cd "$(dirname "$0")"
SRC=$(pwd)
REPO=jahmann82/velo-trainer
BUILD_ONLY=0
for a in "$@"; do
  case "$a" in
    --build-only|-b|--no-gh) BUILD_ONLY=1 ;;
    */*) REPO=$a ;;
    -h|--help) sed -n '2,5p' "$0"; exit 0 ;;
  esac
done
OWNER=$(echo "$REPO" | cut -d/ -f1); NAME=$(echo "$REPO" | cut -d/ -f2)
URL="https://$OWNER.github.io/$NAME/"
VERSION=$(grep -o "const VERSION = '[^']*'" sw.js | cut -d"'" -f2)
BUILD=$(date +%Y%m%d-%H%M%S)
OUT="$SRC/pages-repo"

# 1) Bauen: nur App-Dateien, neue Build-Nummer im Service Worker (löst das Update-Banner aus)
node build.js   # index.html aus src/ zusammensetzen
mkdir -p "$OUT/icons"
cp index.html manifest.json README.md CHANGELOG.md SPEC.md INSTALL.md install-tv-pc.sh "$OUT/"
cp icons/icon-192.png icons/icon-512.png "$OUT/icons/"
mkdir -p "$OUT/vendor"
cp vendor/three.module.min.js vendor/three.LICENSE "$OUT/vendor/"
# Fantasie Ultra: RGBELoader/jsm + lokal vendored postprocessing/n8ao (kein CDN)
cp -a vendor/jsm "$OUT/vendor/"
cp -a vendor/n8ao "$OUT/vendor/"
cp -a vendor/postprocessing "$OUT/vendor/"
mkdir -p "$OUT/assets/tex"
cp -a assets/tex/. "$OUT/assets/tex/"
mkdir -p "$OUT/assets/models"
cp -a assets/models/. "$OUT/assets/models/"
mkdir -p "$OUT/server"
cp server/server.js server/Caddyfile server/backup.sh "$OUT/server/"
[ -f server/README.md ] && cp server/README.md "$OUT/server/"
[ -f ROADMAP.md ] && cp ROADMAP.md "$OUT/"
[ -f CREDITS.md ] && cp CREDITS.md "$OUT/"
cp Dockerfile docker-compose.yml .env.example .dockerignore "$OUT/"
sed "s/^const BUILD = '.*';/const BUILD = '$BUILD';/" sw.js > "$OUT/sw.js"
touch "$OUT/.nojekyll"
# Sicherheitsnetz: ANT+-Netzwerkschlüssel, Datenbanken, .env und Tokens dürfen nie ins Repo
if grep -rIlE "0x[bB]9, ?0x[aA]5|185, ?165, ?33" "$OUT" --exclude-dir=.git; then echo "ABBRUCH: ANT+-Schlüssel gefunden"; exit 1; fi
if find "$OUT" -path "$OUT/.git" -prune -o \( -name "*.db" -o -name "*.db-wal" -o -name ".env" -o -name "admin-token.txt" \) -print | grep -q .; then echo "ABBRUCH: Daten/Secrets im Build"; exit 1; fi
grep -q "const BUILD = '$BUILD'" "$OUT/sw.js" || { echo "Build-Nummer nicht gesetzt"; exit 1; }
ZIP="$SRC/velo-trainer-pages.zip"
rm -f "$ZIP"
(cd "$OUT" && python3 -c "import zipfile,os
z=zipfile.ZipFile('$ZIP','w',zipfile.ZIP_DEFLATED)
root='.'
for dirpath,_,files in os.walk(root):
  for name in files:
    p=os.path.join(dirpath,name)
    if p.startswith('./.git'): continue
    z.write(p, os.path.relpath(p, root))
z.close()")
echo "Gebaut: v$VERSION (Build $BUILD) → $OUT  und  $ZIP"

if [ "$BUILD_ONLY" = "1" ]; then
  echo "Nur gebaut (--build-only). Hochladen: Inhalt von pages-repo/ (oder die ZIP) in die Wurzel des main-Branches von $REPO."
  exit 0
fi

# 2) Veröffentlichen mit gh
command -v gh >/dev/null || { echo "gh CLI fehlt. Nur bauen: ./deploy.sh --build-only"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Nicht bei GitHub angemeldet (gh auth login) – oder nur bauen: ./deploy.sh --build-only"; exit 1; }
cd "$OUT"
if [ ! -d .git ]; then git init -q -b main; fi
git config user.name "Velo-Trainer Deploy"
git config user.email "jahmann82@users.noreply.github.com"
if ! gh repo view "$REPO" >/dev/null 2>&1; then
  echo "Lege öffentliches Repo $REPO an ..."
  gh repo create "$REPO" --public --description "Velo-Trainer – Indoor-Velo-App im Zwift-Stil (PWA)" --homepage "$URL"
fi
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
gh auth setup-git
git add -A
git commit -q -m "Deploy v$VERSION (Build $BUILD)" || echo "Keine Änderungen"
git pull -q --rebase origin main 2>/dev/null || true
git push -u origin main
if ! gh api "repos/$REPO/pages" >/dev/null 2>&1; then
  echo "Schalte GitHub Pages ein (main, /) ..."
  gh api -X POST "repos/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null
fi
echo "Warte auf $URL ..."
for _ in $(seq 1 30); do
  if curl -s "$URL" | grep -q "v$(echo "$VERSION" | cut -d. -f1-2)"; then echo "Live: $URL (Build $BUILD)"; exit 0; fi
  sleep 10
done
echo "Noch nicht live. Pages braucht beim ersten Mal manchmal ein paar Minuten: $URL"
