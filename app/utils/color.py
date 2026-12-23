"""Category colours for icon tiles and highlight cards (same maths as mobile/src/lib/color.ts)."""
import colorsys
import re
from functools import lru_cache


def white_contrast(hex_color: str) -> float:
    """Contrast of white on this colour (WCAG)."""
    def linear(v: float) -> float:
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4

    r, g, b = (linear(int(hex_color[i:i + 2], 16) / 255) for i in (1, 3, 5))
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)


@lru_cache(maxsize=256)
def _tone(hex_color: str | None, s_min: float, s_max: float, light: float, contrast: float, fallback: str) -> dict:
    """Strong background plus a readable text colour from a (muted) category colour.

    Yellow and orange stay bright with dark text – darkened for white text they would turn brown.
    All other hues are darkened just enough for white text.
    """
    def to_hex(hue: float, lightness: float, saturation: float) -> str:
        return "#" + "".join(f"{round(c * 255):02x}" for c in colorsys.hls_to_rgb(hue, lightness, saturation))

    if not hex_color or not re.fullmatch(r"#[0-9a-fA-F]{6}", hex_color):
        return {"bg": fallback, "ink": "#ffffff"}
    h, _, s = colorsys.rgb_to_hls(*(int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    if s >= 0.12 and 10 <= h * 360 <= 75:
        return {"bg": to_hex(h, 0.62, 0.86), "ink": to_hex(h, 0.12, 0.6)}
    if s >= 0.12:  # greys stay grey
        s = min(max(s, s_min), s_max)
    while light > 0.1 and white_contrast(to_hex(h, light, s)) < contrast:
        light -= 0.01
    return {"bg": to_hex(h, light, s), "ink": "#ffffff"}


def tile_tone(hex_color: str | None) -> dict:
    """Small icon tiles: the icon needs 3:1."""
    return _tone(hex_color, 0.62, 0.8, 0.47, 3, "#566865")


def card_tone(hex_color: str | None) -> dict:
    """Large cards with text: 4.5:1 and a little reserve."""
    return _tone(hex_color, 0.6, 0.8, 0.4, 5, "#0b5f56")


def vivid(hex_color: str | None) -> str:
    """Just the strong colour, for map markers and dots."""
    return tile_tone(hex_color)["bg"]
