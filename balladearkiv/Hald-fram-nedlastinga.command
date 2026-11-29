#!/bin/zsh
cd -- "${0:A:h}"
python3 hent.py --retry-failed --workers 1
printf '\nTrykk Enter for å lukke vindauget.\n'
read
