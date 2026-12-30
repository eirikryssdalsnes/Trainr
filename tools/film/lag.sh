#!/bin/bash
# Lager film av én eller flere øvelser: bash lag.sh beinpress kneboy
set -e; cd "$(dirname "$0")"
if [ ! -d mh ]; then git clone -q https://github.com/makehumancommunity/makehuman.git mh; git -C mh checkout -q a8bc2d54ff0ac92e78ff71431b1023eda42bf482; fi
for v in "$@"; do python3 anim.py "$v" "f_$v" 640 12 alle > "$v.log" 2>&1; done
python3 film.py "$@"; python3 legg_inn.py "$@"
