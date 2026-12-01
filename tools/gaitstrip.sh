#!/bin/sh
# joins each move's frames from tools/gaitshot.cjs into one strip picture: tools/gaitstrip.sh <dir> [phone]
cd "$1" || exit 1
nm=${2:-phone}
for f in $(ls $nm-*-00.png | sed "s/^$nm-//; s/-00.png$//"); do
  montage $nm-$f-[0-9][0-9].png -crop 440x700+170+420 +repage -resize 50% -tile x1 -geometry +2+0 -background '#222' strip-$f.png
  convert strip-$f.png -normalize strip-$f.png
done
ls strip-*.png
