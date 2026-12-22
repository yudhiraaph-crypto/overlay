"""Gabungkan src/ dan vendor/ menjadi satu file index.html. Jalankan: python3 build.py"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PARTS = {
    "/*JSZIP*/": "vendor/jszip.min.js",
    "/*LRJS*/": "vendor/libraw.js",
    "/*ENGINE*/": "src/engine.js",
    "/*APP*/": "src/app.js",
}


def main() -> None:
    page = (ROOT / "src/page.html").read_text(encoding="utf-8")
    for mark, name in PARTS.items():
        code = (ROOT / name).read_text(encoding="utf-8")
        if page.count(mark) != 1:
            raise SystemExit(f"Penanda {mark} harus ada tepat satu kali di src/page.html")
        if name.startswith("vendor/") and ("</script" in code.lower() or "<!--" in code):
            raise SystemExit(f"{name} tidak aman disisipkan ke HTML")
        page = page.replace(mark, code)
    (ROOT / "index.html").write_text(page, encoding="utf-8")
    print(f"index.html selesai, {len(page) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
