// Copies third-party browser files from node_modules into app/static/vendor,
// so they are served from our own domain (no CDN, no visitor IPs leaked).
import { cpSync, mkdirSync } from "node:fs";

const font = "node_modules/@fontsource-variable/bricolage-grotesque";
const files = [
  ["node_modules/leaflet/dist/leaflet.js", "app/static/vendor/leaflet/leaflet.js"],
  ["node_modules/leaflet/dist/leaflet.css", "app/static/vendor/leaflet/leaflet.css"],
  ["node_modules/leaflet/LICENSE", "app/static/vendor/leaflet/LICENSE"],
  // Bricolage Grotesque for headings (variable weight, SIL Open Font License)
  [`${font}/files/bricolage-grotesque-latin-wght-normal.woff2`, "app/static/vendor/fonts/bricolage-latin.woff2"],
  [`${font}/files/bricolage-grotesque-latin-ext-wght-normal.woff2`, "app/static/vendor/fonts/bricolage-latin-ext.woff2"],
  [`${font}/LICENSE`, "app/static/vendor/fonts/LICENSE-OFL.txt"],
];

mkdirSync("app/static/vendor/leaflet", { recursive: true });
mkdirSync("app/static/vendor/fonts", { recursive: true });
for (const [from, to] of files) {
  cpSync(from, to);
  console.log(`copied ${to}`);
}
