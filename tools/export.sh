#!/bin/sh
# Exports every .aseprite to a horizontal strip PNG + JSON in export/. Runs from any directory.
# Set ASEPRITE to use another binary.
ASE="${ASEPRITE:-C:/dev/aseprite/build/bin/aseprite.exe}"
cd "$(dirname "$0")/.." || exit 1
for f in aseprite/*.aseprite; do
  n=$(basename "$f" .aseprite)
  "$ASE" -b "$f" --sheet-type horizontal --sheet "export/$n.png" --data "export/$n.json" --list-tags --format json-array >/dev/null || echo "FAILED $n"
done
# Aseprite writes CRLF on Windows; the repository is LF (.gitattributes), so strip the CRs to keep git status quiet.
python -c "import glob;[open(p,'wb').write(open(p,'rb').read().replace(b'\r\n',b'\n')) for p in glob.glob('export/*.json')]"
echo "exported $(ls export/*.png | wc -l) sheets"
