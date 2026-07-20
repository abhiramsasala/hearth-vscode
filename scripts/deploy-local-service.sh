#!/bin/zsh

set -e

ROOT_DIR="${0:A:h:h}"
SERVICE_DIR="$HOME/Library/Application Support/Hearth"

cd "$ROOT_DIR"
npm ci
npm run build

mkdir -p "$SERVICE_DIR"
ditto "$ROOT_DIR/dist" "$SERVICE_DIR/dist"
cp "$ROOT_DIR/server.js" "$ROOT_DIR/package.json" "$ROOT_DIR/package-lock.json" "$SERVICE_DIR/"

cd "$SERVICE_DIR"
npm ci --omit=dev
