/** Colour maths without imports (testable). Same as app/utils/color.py on the website. */

function toHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + rgb.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("");
}

/** Contrast of white on this colour (WCAG). */
export function whiteContrast(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

export type Tone = { bg: string; ink: string };

function hsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return [h, s, l];
}

/**
 * Turns a (muted) category colour into a strong background plus a readable text colour.
 * Yellow and orange stay bright with dark text – darkened for white text they would turn brown.
 * All other hues are darkened just enough for white text.
 */
function tone(hex: string | undefined, sat: [number, number], light: number, contrast: number, fallback: string): Tone {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return { bg: fallback, ink: "#ffffff" };
  const [h, s] = hsl(hex);
  if (s >= 0.12 && h >= 10 && h <= 75) return { bg: toHex(h, 0.86, 0.62), ink: toHex(h, 0.6, 0.12) };
  const S = s < 0.12 ? s : Math.min(Math.max(s, sat[0]), sat[1]); // greys stay grey
  let L = light;
  while (L > 0.1 && whiteContrast(toHex(h, S, L)) < contrast) L -= 0.01;
  return { bg: toHex(h, S, L), ink: "#ffffff" };
}

/** Small icon tiles: the icon needs 3:1. */
export const tileTone = (hex: string | undefined) => tone(hex, [0.62, 0.8], 0.47, 3, "#566865");

/** Large cards with text: 4.5:1 and a little reserve. */
export const cardTone = (hex: string | undefined) => tone(hex, [0.6, 0.8], 0.4, 5, "#0b5f56");
