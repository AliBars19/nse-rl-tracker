#!/bin/sh
# Regenerates the placeholder images in fixtures/ (ImageMagick 7). Not real photos:
# dark gradients with a lighter person-like silhouette so cover fit, focal point
# and fades can be judged. Run from the project root: sh fixtures/make.sh
set -e
cd "$(dirname "$0")"

person() { # out bg1 bg2 figure-colour width height
  w=$5; h=$6
  cx=$((w / 2)); hy=$((h * 30 / 100)); hr=$((w * 15 / 100))
  sy=$((h * 62 / 100)); sx=$((w * 34 / 100)); sh=$((h * 30 / 100))
  magick -size ${w}x${h} gradient:"$2"-"$3" \
    \( -size ${w}x${h} xc:none -fill "$4" \
       -draw "circle $cx,$hy $((cx + hr)),$hy" \
       -draw "roundrectangle $((cx - hr / 2)),$((hy + hr - 10)) $((cx + hr / 2)),$((hy + hr * 2)) 20,20" \
       -draw "ellipse $cx,$((sy + sh)) $sx,$sh 0,360" \
       -blur 0x6 \) -composite \
    -attenuate 0.35 +noise Gaussian -quality 72 -strip "$1"
}

person photo-1.jpg '#2a2f3a' '#07090d' '#8c8f99' 1600 2133
person photo-2.jpg '#3a1d20' '#0b0b0a' '#b0a49a' 1600 2133
person photo-3.jpg '#1d3a30' '#050806' '#9fb1a8' 1600 2133
person headshot-1.jpg '#30343e' '#121318' '#a8acb6' 800 800
person headshot-2.jpg '#3b2a1a' '#120d08' '#c0b0a0' 800 800

crest() { # out fill letter
  magick -size 512x512 xc:none -fill "$2" -stroke white -strokewidth 14 \
    -draw "path 'M 96,70 L 416,70 L 416,260 Q 416,400 256,470 Q 96,400 96,260 Z'" \
    -fill white -stroke none -font ../assets/fonts/Archivo-var.ttf -pointsize 250 -gravity center \
    -annotate +0+10 "$3" -depth 8 -strip "$1"
}

crest crest-opp-1.png '#1f5fbf' 'H'
crest crest-opp-2.png '#1f8a4c' 'W'
