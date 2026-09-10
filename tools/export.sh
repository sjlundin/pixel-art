#!/bin/sh
# Exports every .aseprite to a horizontal strip PNG + JSON in export/
ASE=C:/dev/aseprite/build/bin/aseprite.exe
cd C:/dev/pixel-art || exit 1
for f in aseprite/*.aseprite; do
  n=$(basename "$f" .aseprite)
  "$ASE" -b "$f" --sheet-type horizontal --sheet "export/$n.png" --data "export/$n.json" --list-tags --format json-array >/dev/null || echo "FAILED $n"
done
echo "exported $(ls export/*.png | wc -l) sheets"
