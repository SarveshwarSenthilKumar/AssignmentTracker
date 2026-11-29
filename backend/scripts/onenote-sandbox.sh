#!/bin/sh
# Linux compatibility converter. Requires bubblewrap and a system Python
# installation with the pinned importer dependency already installed.
set -eu
[ "$#" -eq 6 ] || exit 64
work=$1
python=$2
importer=$3
source=$4
mode=$6
[ "$mode" = compatibility ] || exit 64
case "$python" in /usr/*|python3) ;; *) exit 64 ;; esac
case "$source" in
  "$work/section.one") input=/work/section.one ;;
  "$work/notebook.onepkg") input=/work/notebook.onepkg ;;
  *) exit 64 ;;
esac
set -- --unshare-all --die-with-parent --new-session --cap-drop ALL --clearenv \
  --ro-bind /usr /usr --proc /proc --dev /dev --dir /tmp \
  --ro-bind "$importer" /import_onenote.py --bind "$work" /work \
  --chdir /work --setenv PATH /usr/local/bin:/usr/bin:/bin \
  --setenv PYTHONIOENCODING utf-8 --setenv PYTHONNOUSERSITE 1 --setenv TMPDIR /work
for directory in /bin /lib /lib64; do
  if [ -L "$directory" ]; then
    set -- "$@" --symlink "$(readlink "$directory")" "$directory"
  elif [ -d "$directory" ]; then
    set -- "$@" --ro-bind "$directory" "$directory"
  fi
done
exec bwrap "$@" "$python" /import_onenote.py "$input" /work/extracted compatibility
