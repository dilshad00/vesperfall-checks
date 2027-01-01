#!/bin/bash
# bash art-tools/convert-animals.sh <folder with the glb files> <folder for scraps>   (from work/v3; writes ../art/animals.bin)
A="$1";S="$2";run(){ n=$1;shift;python -P art-tools/convert-animals.py "$A" "$S/a$n.bin" "$S/a$n.png" "$@" 2>&1|sed 's/np.float64(\([0-9.-]*\))/\1/g';}
run 1 deer stag & run 2 wolf & run 3 horse & run 4 boar cow sheep hen & run 5 elk moose & run 6 bear & wait
python -P art-tools/convert-animals.py join ../art/animals.bin "$S"/a[1-6].bin
