# Tempel Overlay Massal

Aplikasi satu halaman untuk mengedit foto RAW dan JPEG secara massal, lalu menempelkan overlay PNG sesuai rasio Instagram. Semua diproses di browser. Tidak ada foto yang diunggah ke server.

## Cara pakai

Buka `index.html` di Chrome atau Edge, lalu ikuti empat langkahnya.

1. **Preset**: buka folder foto, lalu pakai preset ke satu foto, foto yang ditandai, atau semua. Bisa mengimpor preset Lightroom `.xmp`, `.lrtemplate`, `.dng`, atau `.zip`.
2. **Edit**: atur cahaya, warna, kurva, HSL, gradasi warna, efek, ketajaman, noise, dan kemiringan foto.
3. **Overlay**: pilih rasio, lalu pilih jenis overlay di rasio itu.
4. **Unduh**: unduh satu foto, yang ditandai, atau semua, dalam satu atau beberapa ukuran.

### Nama file overlay

Rasio dikenali dari ukuran PNG, dan nama jenis diambil dari nama file. Contoh: `turnamen-1x1.png`, `turnamen-3x4.png`, dan `turnamen-9x16.png` menjadi jenis **Turnamen** di tiga rasio.

### Batasan

- Preset Lightroom ditiru semirip mungkin, tidak persis sama. Masker dan profil warna Adobe tidak ikut.
- Foto yang diedit diekspor maksimal 26 MP.
- RAW yang sudah diuji: Canon CR2, Nikon NEF, Sony ARW.
- Overlay, preset, dan riwayat edit tersimpan di browser masing-masing. Data itu tidak ikut pindah ke perangkat lain.

## Isi repo

| Bagian | Isi |
| --- | --- |
| `index.html` | Hasil jadi, langsung bisa dibuka |
| `src/page.html` | Tampilan dan gaya |
| `src/app.js` | Alur aplikasi: foto, preset, overlay, unduh |
| `src/engine.js` | Mesin edit WebGL2 dan pembaca preset |
| `vendor/` | JSZip dan LibRaw yang sudah dikompilasi, beserta lisensinya |
| `libraw/` | Kode pembungkus dan skrip untuk membangun ulang LibRaw |
| `build.py` | Menggabungkan `src/` dan `vendor/` menjadi `index.html` |

Setelah mengubah file di `src/`, jalankan:

```
python3 build.py
```

## Menayangkan lewat GitHub Pages

Di repo, buka **Settings → Pages**, pilih **Deploy from a branch**, lalu branch utama dan folder `/ (root)`.

## Komponen pihak ketiga

- [LibRaw 0.22.3](https://github.com/LibRaw/LibRaw), LGPL-2.1 atau CDDL-1.0
- [libjpeg-turbo 2.1.5.1](https://github.com/libjpeg-turbo/libjpeg-turbo), lisensi IJG dan BSD
- [zlib 1.3.1](https://github.com/madler/zlib), lisensi zlib
- [JSZip 3.10.1](https://github.com/Stuk/jszip), MIT

Teks lisensinya ada di `vendor/licenses/`.
