"""Generate PWA icons, favicon and the default Open Graph image into app/static/img/.

Run once (or after changing colors):  python scripts/make_icons.py
The outputs are committed, so the server never needs to run this.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "app" / "static" / "img"

SLATE = (42, 37, 32)        # city flag, dark bands  #2a2520
HONEY = (227, 169, 43)      # city flag, gold band  #e3a92b
WHITE = (255, 255, 255)
CANVAS = (243, 246, 245)    # gray-50 (tailwind.config.js)
INK = (22, 33, 31)          # gray-900
MUTED = (86, 104, 101)      # gray-500
PETROL = (11, 95, 86)       # brand-800


def flag(draw: ImageDraw.ImageDraw, box: tuple[float, float, float, float], radius: float) -> None:
    """The logo mark: a small Amberg flag, dark – gold – dark."""
    x0, y0, x1, y1 = box
    h = (y1 - y0) / 3
    draw.rounded_rectangle(box, radius=radius, fill=SLATE)
    draw.rectangle((x0, y0 + h, x1, y0 + 2 * h), fill=HONEY)


def app_icon(size: int, flag_width: float, rounded: bool = True) -> Image.Image:
    scale = 4  # draw big, shrink for smooth edges
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    if rounded:
        draw.rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.22), fill=WHITE)
    else:
        draw.rectangle((0, 0, s, s), fill=WHITE)
    w = s * flag_width
    h = w * 0.72
    x0, y0 = (s - w) / 2, (s - h) / 2
    flag(draw, (x0, y0, x0 + w, y0 + h), radius=w * 0.14)
    return img.resize((size, size), Image.Resampling.LANCZOS)


def og_image() -> Image.Image:
    """Preview card for shared links: flag mark, name and question on the petrol header colour."""
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), PETROL)
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle((60, 60, w - 60, h - 60), radius=48, fill=WHITE)
    flag(draw, (130, 236, 130 + 176, 236 + 127), radius=24)
    draw.text((354, 214), "Amberg Live", font=ImageFont.load_default(size=100), fill=INK)
    draw.text((358, 336), "Was ist los in Amberg?", font=ImageFont.load_default(size=46), fill=MUTED)
    draw.rounded_rectangle((358, 412, 358 + 120, 412 + 10), radius=5, fill=HONEY)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    app_icon(192, 0.62).save(OUT / "icon-192.png")
    app_icon(512, 0.62).save(OUT / "icon-512.png")
    # Maskable: full-bleed background, flag well inside the 80 % safe zone.
    app_icon(512, 0.50, rounded=False).save(OUT / "icon-maskable-512.png")
    app_icon(180, 0.62, rounded=False).convert("RGB").save(OUT / "apple-touch-icon.png")
    # Favicon: just the flag, larger, so it stays readable at 16 px.
    app_icon(48, 0.86).save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    og_image().save(OUT / "og-default.png", optimize=True)
    for f in sorted(OUT.iterdir()):
        print(f"{f.name:28} {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
