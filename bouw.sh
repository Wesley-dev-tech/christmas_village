#!/bin/sh
# Maakt van alle code in src/ en van Three.js een klein bestand: dorp.js. Dat laadt vlugger dan tientallen losse bestanden.
# Na elke wijziging in src/ opnieuw draaien: sh bouw.sh
set -e
cd "$(dirname "$0")"
npx --yes esbuild@0.25.12 src/main.js --bundle --minify --format=esm --target=es2022 --legal-comments=none \
  --alias:three=./vendor/three/three.module.js --alias:three/addons=./vendor/three/addons --outfile=dorp.js
