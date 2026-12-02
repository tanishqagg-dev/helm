#!/bin/zsh
# Run a list of suite.py benchmarks under one campaign tag, interleaving variants.
#
#   campaign.sh <tag> "<variant> <variant> ..." [bench ...]
#
# Each run waits (bounded) for another chat's build to finish and for the 1-minute
# load average to fall under 12, so most samples avoid compile load; host load and
# build state are recorded in every result either way. Log:
# ~/Developer/helm-bench.noindex/logs/campaign-<tag>.log
set -u
tag=$1; variants=(${=2}); shift 2
benches=(${@:-startup-warm startup-cold newtab idle pageload session10 speedometer jetstream})
here=${0:A:h}
py=$here/.venv/bin/python
log=~/Developer/helm-bench.noindex/logs/campaign-$tag.log
gate=(--wait-build 1800 --max-load 12 --max-wait 300 --tag $tag)
echo "$(date '+%F %T') campaign $tag: ${variants[*]} :: ${benches[*]}" >> $log
for b in $benches; do
  case $b in
    startup-warm) $py $here/suite.py startup --mode warm --runs 12 --variants $variants $gate ;;
    startup-cold) $py $here/suite.py startup --mode cold --runs 8 --variants $variants $gate ;;
    newtab)       $py $here/suite.py newtab --runs 4 --variants $variants $gate ;;
    idle)         $py $here/suite.py idle --runs 4 --variants $variants $gate ;;
    pageload)     $py $here/suite.py pageload --runs 4 --variants $variants $gate ;;
    session10)    $py $here/suite.py session --tabs 10 --runs 3 --variants $variants $gate ;;
    session30)    $py $here/suite.py session --tabs 30 --runs 3 --switches 40 --variants $variants $gate ;;
    longidle)     $py $here/suite.py longidle --tabs 10 --runs 4 --variants $variants $gate ;;
    longmem10)    $py $here/suite.py longmem --tabs 10 --minutes 70 --variants $variants $gate ;;
    longmem30)    $py $here/suite.py longmem --tabs 30 --minutes 70 --variants $variants $gate ;;
    footprint10)  $py $here/suite.py longmem --tabs 10 --at 1 5 15 --name footprint --runs 2 --variants $variants $gate ;;
    footprint30)  $py $here/suite.py longmem --tabs 30 --at 1 5 15 --name footprint --runs 2 --variants $variants $gate ;;
    headroom)     $py $here/suite.py headroom --runs 2 --variants none $variants $gate ;;
    headroom-grow) $py $here/suite.py headroom --grow 0.5 --grow-start 1 --grow-max 22 --min-free 50 --max-compressor-gb 3 --wait-screen 9000 --runs 2 --variants none $variants $gate ;;
    returncost)   for a in external freeze none; do $py $here/suite.py returncost --action $a --runs 3 --variants $variants $gate; done ;;
    speedometer)  $py $here/suite.py speedometer --runs 5 --variants $variants $gate ;;
    jetstream)    $py $here/suite.py jetstream --runs 5 --variants $variants $gate ;;
    *) echo "unknown bench $b" ;;
  esac >> $log 2>&1
  echo "$(date '+%F %T') done $b (exit $?)" >> $log
done
echo "$(date '+%F %T') campaign $tag finished" >> $log
