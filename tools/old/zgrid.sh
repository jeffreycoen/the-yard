#!/bin/bash
# runs one config over step seeds 1..6 and still; prints one summary line per run
cfg="$*"
for sd in 1 2 3 4 5 6; do echo "$sd step $cfg"; done | xargs -P 4 -I{} sh -c 'timeout 1500 node /home/user/st/zbench.cjs {}'
