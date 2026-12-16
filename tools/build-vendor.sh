#!/bin/sh
# Regenera vendor/three.min.js (Three.js + Reflector + RoomEnvironment) como un único script clásico (funciona con file://).
# Uso: cd tools && npm i three esbuild && sh build-vendor.sh
npx esbuild three-entry.js --bundle --minify --format=iife --global-name=THREE --outfile=../vendor/three.min.js --log-level=warning
