"""Vyrara Android/Tauri ikonu: mevcut koyu V, Rust #F74C00 zemin.

Kullanim: python scripts/generate-android-icons.py
Cikti: social-assets/vyrara-android-rust-1024.png (Tauri icon girdisi)
Web/PWA ikonlari DEGISTIRILMEZ; bu yalnizca APK ikonudur.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "social-assets" / "vyrara-logo-transparent.png"
OUT = ROOT / "social-assets" / "vyrara-android-rust-1024.png"
RUST = (247, 76, 0, 255)  # #F74C00
WHITE = (255, 255, 255, 255)
SS = 4


def extract_logo(src_path: Path) -> Image.Image:
    src = Image.open(src_path).convert("RGBA")
    # Arka plansiz kaynak: alfa kanali zaten V sekli; beyaza duzleme yapma.
    alpha = src.getchannel("A")
    if alpha.getextrema() != (255, 255):
        bbox = alpha.point(lambda p: 255 if p > 10 else 0).getbbox()
        if bbox is None:
            raise ValueError(f"Logo bbox bulunamadi: {src_path}")
        return src.crop(bbox)
    flat = Image.alpha_composite(Image.new("RGBA", src.size, WHITE), src)
    r, g, b, _ = flat.split()
    width, height = flat.size
    r_data = list(r.getdata())
    g_data = list(g.getdata())
    b_data = list(b.getdata())
    min_x, min_y = width, height
    max_x, max_y = -1, -1
    for y in range(height):
        row = y * width
        for x in range(width):
            i = row + x
            if r_data[i] < 250 or g_data[i] < 250 or b_data[i] < 250:
                min_x = min(min_x, x)
                min_y = min(min_y, y)
                max_x = max(max_x, x)
                max_y = max(max_y, y)
    if max_x < min_x or max_y < min_y:
        raise ValueError(f"Logo bbox bulunamadi: {src_path}")
    crop = flat.crop((min_x, min_y, max_x + 1, max_y + 1))
    # Koyu V'yi siyaha, beyazı saydama cevir: kenar gri tonlari yari saydam
    # olur, Rust zemin uzerinde beyaz kutu kalmaz.
    r, g, b, _ = crop.split()
    alpha = r.point(lambda p: 255 - p)
    out = Image.new("RGBA", crop.size, (0, 0, 0, 0))
    out.putalpha(alpha)
    return out


def main() -> None:
    logo = extract_logo(SRC)
    size = 1024
    canvas_size = size * SS
    coverage = 0.68
    lw, lh = logo.size
    scale = (canvas_size * coverage) / max(lw, lh)
    target_w = max(1, round(lw * scale))
    target_h = max(1, round(lh * scale))
    resized = logo.resize((target_w, target_h), Image.LANCZOS)
    canvas = Image.new("RGBA", (canvas_size, canvas_size), RUST)
    ox = (canvas_size - target_w) // 2
    oy = (canvas_size - target_h) // 2
    canvas.paste(resized, (ox, oy), resized)
    final = canvas.resize((size, size), Image.LANCZOS)
    final.save(OUT, optimize=True)
    print(f"yazildi: {OUT} ({size}x{size}, Rust #F74C00, V kapsama %{coverage:.0%})")
    write_android_icons(final, logo)


# Android legacy ikon: tam kare Rust+V. Adaptive foreground: saydam zemin
# uzerinde siyah V, guvenli bolge icinde (%62) ortali.
LEGACY_SIZES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FOREGROUND_SIZES = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}


def write_android_icons(rust_master: Image.Image, logo_dark: Image.Image) -> None:
    res_root = ROOT / "src-tauri" / "gen" / "android" / "app" / "src" / "main" / "res"
    if not res_root.exists():
        print("atlanildi: Android res dizini yok (tauri android init gerekli)")
        return
    lw, lh = logo_dark.size
    for density, px in LEGACY_SIZES.items():
        folder = res_root / f"mipmap-{density}"
        folder.mkdir(parents=True, exist_ok=True)
        legacy = rust_master.resize((px, px), Image.LANCZOS)
        legacy.save(folder / "ic_launcher.png", optimize=True)
        legacy.save(folder / "ic_launcher_round.png", optimize=True)
    for density, px in FOREGROUND_SIZES.items():
        folder = res_root / f"mipmap-{density}"
        folder.mkdir(parents=True, exist_ok=True)
        scale = (px * 0.62) / max(lw, lh)
        tw = max(1, round(lw * scale))
        th = max(1, round(lh * scale))
        fg = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        fg.paste(logo_dark.resize((tw, th), Image.LANCZOS), ((px - tw) // 2, (px - th) // 2), logo_dark.resize((tw, th), Image.LANCZOS))
        fg.save(folder / "ic_launcher_foreground.png", optimize=True)
    print("yazildi: Android legacy + adaptive foreground ikonlari")


if __name__ == "__main__":
    main()
