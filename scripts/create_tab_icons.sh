#!/usr/bin/env bash
set -e
mkdir -p "miniprogram/images/tab"
# Small transparent 1x1 PNG base64
b64="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII="
for name in home home-active category category-active cart cart-active mine mine-active; do
  echo "$b64" | base64 --decode > "miniprogram/images/tab/${name}.png"
  echo "Created miniprogram/images/tab/${name}.png"
done
