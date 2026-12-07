#!/bin/sh
# Regenerates the transparent "player cut-out" placeholders in fixtures/ (ImageMagick 7),
# used by the versus, line-up and series card samples. Not real photos: a lit
# person-like silhouette on a transparent background, so cut-out layering can be judged.
# Run from the project root: sh fixtures/make-cutouts.sh
set -e
cd "$(dirname "$0")"

cutout() { # out top-colour bottom-colour width height
  w=$4; h=$5
  cx=$((w / 2)); hy=$((h * 24 / 100)); hr=$((w * 16 / 100))
  sx=$((w * 46 / 100)); sh=$((h * 54 / 100))
  magick -size ${w}x${h} xc:black -fill white \
    -draw "circle $cx,$hy $((cx + hr)),$hy" \
    -draw "roundrectangle $((cx - hr / 2)),$((hy + hr - 10)) $((cx + hr / 2)),$((hy + hr * 2)) 20,20" \
    -draw "ellipse $cx,$h $sx,$sh 0,360" \
    -blur 0x2 mask.png
  magick -size ${w}x${h} gradient:"$2"-"$3" \
    mask.png -alpha off -compose CopyOpacity -composite -depth 8 -strip "$1"
  rm -f mask.png
}

cutout cutout-1.png '#c9ccd4' '#3a3e48' 720 960
cutout cutout-2.png '#d8c3b4' '#4a3428' 720 960
