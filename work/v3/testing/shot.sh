# bash shot.sh <scenes...>: builds the lab and takes pictures here.
set -o pipefail
node build.mjs --test testing/watch.js testing/lab.html | tail -1 && ANGLE=${ANGLE:-d3d11} node testing/look.mjs "$@" 2>&1 | tail -${T:-12}
