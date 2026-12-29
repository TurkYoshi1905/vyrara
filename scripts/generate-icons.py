"""Vyrara PWA/favicon ikonlarini legacy logo (social-assets/vyrara-logo-dark-512.png)
uzerinden opak beyaz (#FFFFFF) zeminli koyu V olarak uretir.

Kullanim: python scripts/generate-icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SRC = ROOT / "social-assets" / "vyrara-logo-dark-512.png"
BG = (255, 255, 255, 255)
WHITE_THRESHOLD = 250  # bu degerin altindaki kanallar logo pikseli sayilir
SS = 4  # yuvarlatilmis koseler icin supersampling carpani


def extract_logo(src_path: Path) -> Image.Image:
    """Kaynak PNG'deki koyu 'V' logosunun dar sinir kutusunu (bbox) kirpar."""
    src = Image.open(src_path).convert("RGBA")
    # Olasi yari saydam pikselleri opak beyaz zeminle duzlestir
    flat = Image.alpha_composite(Image.new("RGBA", src.size, BG), src)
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
            if r_data[i] < WHITE_THRESHOLD or g_data[i] < WHITE_THRESHOLD or b_data[i] < WHITE_THRESHOLD:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y

    if max_x < min_x or max_y < min_y:
        raise ValueError(f"Logo bbox bulunamadi: {src_path}")

    return flat.crop((min_x, min_y, max_x + 1, max_y + 1))


def render(logo: Image.Image, size: int, coverage: float, rounded: bool = False) -> Image.Image:
    lw, lh = logo.size
    canvas_size = size * SS if rounded else size
    scale = (canvas_size * coverage) / max(lw, lh)
    target_w = max(1, round(lw * scale))
    target_h = max(1, round(lh * scale))

    resized = logo.resize((target_w, target_h), Image.LANCZOS)
    canvas = Image.new("RGBA", (canvas_size, canvas_size), BG)
    ox = (canvas_size - target_w) // 2
    oy = (canvas_size - target_h) // 2
    canvas.paste(resized, (ox, oy))

    if rounded:
        mask = Image.new("L", (canvas_size, canvas_size), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, canvas_size - 1, canvas_size - 1],
            radius=canvas_size * 0.21,
            fill=255,
        )
        canvas.putalpha(mask)
        return canvas.resize((size, size), Image.LANCZOS)

    return canvas


def main():
    logo = extract_logo(SRC)
    print(f"kaynak: {SRC.name} -> kirpilmis logo: {logo.size[0]}x{logo.size[1]}")

    # any: ~%74 | maskable: safe-zone (merkez %80 cap) icinde ~%58 | apple: ~%70 | favicon: yuvarlak %76
    jobs = [
        ("icon-144.png", 144, 0.74, False),
        ("icon-192.png", 192, 0.74, False),
        ("icon-384.png", 384, 0.74, False),
        ("icon-512.png", 512, 0.74, False),
        ("maskable-192.png", 192, 0.58, False),
        ("maskable-512.png", 512, 0.58, False),
        ("apple-touch-icon.png", 180, 0.70, False),
        ("favicon-16.png", 16, 0.76, True),
        ("favicon-32.png", 32, 0.76, True),
        ("favicon-48.png", 48, 0.76, True),
    ]
    rendered: dict[int, Image.Image] = {}
    for name, size, coverage, rounded in jobs:
        out = PUBLIC / name
        img = render(logo, size, coverage, rounded)
        img.save(out, optimize=True)
        rendered[size] = img
        print(f"{name}: {size}x{size} coverage={coverage:.0%} rounded={rounded}")

    # Cok boyutlu ICO: Chrome'un site-bilgisi paneli ve eski istemciler /favicon.ico arar.
    ico_sizes = [16, 32, 48]
    ico = rendered[48].copy()
    ico.save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(s, s) for s in ico_sizes],
        append_images=[rendered[s].copy() for s in ico_sizes if s != 48],
    )
    print(f"favicon.ico: {ico_sizes}")
    print("tamam")


if __name__ == "__main__":
    main()
