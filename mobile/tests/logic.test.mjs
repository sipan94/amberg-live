// Pure logic, run directly by Node (no phone, no extra test library):  npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { linkify } from "../src/lib/linkify.ts";
import { berlinTime, berlinWeekday, reminderTime } from "../src/lib/time.ts";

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
