#!/usr/bin/env bash
# Bangun ulang vendor/libraw.js dari kode sumber resmi. Perlu: emscripten, cmake, git.
set -euo pipefail
cd "$(dirname "$0")"; HERE=$PWD; mkdir -p work && cd work
[ -d LibRaw ] || git clone --depth 1 -b 0.22.3 https://github.com/LibRaw/LibRaw
[ -d zlib ]   || git clone --depth 1 -b v1.3.1 https://github.com/madler/zlib
[ -d jt ]     || git clone --depth 1 -b 2.1.5.1 https://github.com/libjpeg-turbo/libjpeg-turbo jt

mkdir -p zo; for f in adler32 crc32 inflate inftrees inffast zutil uncompr compress deflate trees; do emcc -O3 -c zlib/$f.c -o zo/$f.o; done
emar rcs libz.a zo/*.o

mkdir -p jb && cd jb
emcmake cmake ../jt -DWITH_SIMD=0 -DENABLE_SHARED=0 -DCMAKE_BUILD_TYPE=Release -DWITH_TURBOJPEG=0
sed -i 's/^#define *SIZEOF_SIZE_T.*/#define SIZEOF_SIZE_T 4/' jconfigint.h
make jpeg-static; cd ..

F="-O3 -msimd128 -fexceptions -DLIBRAW_NOTHREADS -DUSE_ZLIB -DUSE_JPEG -DUSE_JPEG8 -Izlib -Ijt -Ijb -w -ILibRaw"
mkdir -p obj
find LibRaw/src -name '*.cpp' ! -name '*_ph.cpp' | while read -r c; do o=obj/$(echo "$c" | tr '/' '_').o; [ -f "$o" ] || em++ $F -c "$c" -o "$o"; done
em++ $F -c "$HERE/wrap.cpp" -o obj/wrap.o
em++ $F obj/*.o jb/libjpeg.a libz.a -o "$HERE/../vendor/libraw.js" \
  -sMODULARIZE=1 -sEXPORT_NAME=LR -sSINGLE_FILE=1 -sENVIRONMENT=worker -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=4GB \
  -sINITIAL_MEMORY=64MB -sFILESYSTEM=0 -sEXPORTED_RUNTIME_METHODS=UTF8ToString -sEXPORTED_FUNCTIONS=_free -sDYNAMIC_EXECUTION=0
echo "vendor/libraw.js selesai. Lanjutkan dengan: python3 build.py"
