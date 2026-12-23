// Pure logic, run directly by Node (no phone, no extra test library):  npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { linkify } from "../src/lib/linkify.ts";
import { cardTone, tileTone, whiteContrast } from "../src/lib/color.ts";
import { addDays, berlinDate, berlinTime, berlinWeekday, reminderTime, weekdayIndex } from "../src/lib/time.ts";

const utc = (s) => Date.parse(s);

test("Amberg time is independent of the phone's time zone", () => {
  assert.equal(berlinTime("2026-12-24T19:00:00"), utc("2026-12-24T18:00:00Z")); // winter: UTC+1
  assert.equal(berlinTime("2026-07-01T19:00:00"), utc("2026-07-01T17:00:00Z")); // summer: UTC+2
});

test("both clock changes", () => {
  assert.equal(berlinTime("2027-03-28T01:30:00"), utc("2027-03-28T00:30:00Z"));
  assert.equal(berlinTime("2027-03-28T03:30:00"), utc("2027-03-28T01:30:00Z"));
  assert.equal(berlinTime("2026-10-25T12:00:00"), utc("2026-10-25T11:00:00Z"));
});

test("text that is no date", () => assert.ok(Number.isNaN(berlinTime("bald"))));

test("reminder: 2 hours before, never in the past", () => {
  const now = utc("2026-12-24T10:00:00Z");
  assert.equal(reminderTime("2026-12-24T19:00:00", now), utc("2026-12-24T16:00:00Z"));
  assert.equal(reminderTime("2026-12-24T12:30:00", now), null);
  assert.equal(reminderTime("kaputt", now), null);
});

test("weekday in Amberg, also just after midnight", () => {
  assert.equal(berlinWeekday(utc("2026-12-23T22:59:00Z")), "mi");
  assert.equal(berlinWeekday(utc("2026-12-23T23:01:00Z")), "do");
});

test("links in descriptions", () => {
  assert.deepEqual(linkify("Ohne Link"), [{ text: "Ohne Link" }]);
  assert.deepEqual(linkify("Karten: www.amberg.de. Danke!"), [
    { text: "Karten: " }, { text: "www.amberg.de", href: "https://www.amberg.de" }, { text: ". Danke!" }]);
  assert.deepEqual(linkify("info@verein.de (https://verein.de/a?b=1)").map((p) => p.href).filter(Boolean),
    ["mailto:info@verein.de", "https://verein.de/a?b=1"]);
});

test("dates for the week strip", () => {
  assert.equal(berlinDate(utc("2026-12-31T22:59:00Z")), "2026-12-31");
  assert.equal(berlinDate(utc("2026-12-31T23:01:00Z")), "2027-01-01");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2027-03-27", 2), "2027-03-29"); // across the clock change
  assert.equal(weekdayIndex("2026-12-23"), 2);
  assert.equal(weekdayIndex("2026-12-27"), 6);
});

test("category colours: greys stay grey, nonsense gets a fallback", () => {
  assert.match(tileTone("#777777").bg, /^#(..)\1\1$/);
  assert.equal(tileTone("rot").bg, "#566865");
  assert.equal(tileTone(undefined).ink, "#ffffff");
});

test("text is readable on every category colour (WCAG)", () => {
  // contrast of two colours from their contrast with white
  const contrast = ({ bg, ink }) => {
    const [a, b] = [whiteContrast(bg), whiteContrast(ink)];
    return Math.max(a, b) / Math.min(a, b);
  };
  for (const c of ["#b34d6d", "#5e8c4f", "#3f7aa3", "#c0683d", "#7a5ea3", "#b98a2e", "#33807a", "#7b746a", "#ffee00", "#00ff66", "#ffffff"]) {
    assert.ok(contrast(cardTone(c)) >= 4.5, `text on ${c}`);
    assert.ok(contrast(tileTone(c)) >= 3, `icon on ${c}`);
  }
});
