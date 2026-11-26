import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { findBanned } from "@/lib/banned";
import { GLOSSARY_TERMS } from "@/lib/glossary";

const DISPUTED_VERSE_RE = /\b(?:33:33|5:55|5:67)\b/;

function collectStrings(value: unknown, trail = "root"): { path: string; text: string }[] {
  if (typeof value === "string") return [{ path: trail, text: value }];
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectStrings(item, `${trail}[${idx}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      collectStrings(v, `${trail}.${k}`)
    );
  }
  return [];
}

describe("banned words", () => {
  it.each([
    "the Shia view",
    "Shi’a scholars",
    "a Sunni text",
    "Twelver",
    "every sect",
    "a madhhab",
    "Abu Bakr",
    "Umar said",
    "Mu’awiya",
    "Muawiya",
    "Imamate",
    "Saqifa",
    "Fadak",
    "Ghadir",
    "the Occultation",
    "Ziyarat",
    "succession",
  ])("catches %s", (t) => expect(findBanned(t)).not.toBeNull());

  it.each([
    "insect and intersect",
    "a dissection",
    "Umara",
    "Imam Ali ibn Abi Talib",
    "Husayn",
    "Karbala",
  ])("allows %s", (t) => expect(findBanned(t)).toBeNull());

  it("finds zero banned terms or disputed verses across all content/*.json files", () => {
    const contentDir = path.join(process.cwd(), "content");
    const files = fs
      .readdirSync(contentDir)
      .filter((f) => /^tier-\d+\.json$/.test(f) || f === "placement.json")
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(2);

    for (const file of files) {
      const raw: unknown = JSON.parse(
        fs.readFileSync(path.join(contentDir, file), "utf8")
      );
      for (const entry of collectStrings(raw, file)) {
        expect(
          findBanned(entry.text),
          `Banned term in ${entry.path}`
        ).toBeNull();
        expect(
          DISPUTED_VERSE_RE.test(entry.text),
          `Disputed verse in ${entry.path}`
        ).toBe(false);
      }
    }
  });

  it("finds zero banned terms or disputed verses in GLOSSARY_TERMS", () => {
    for (const term of GLOSSARY_TERMS) {
      for (const entry of collectStrings(term, `glossary.${term.id}`)) {
        expect(
          findBanned(entry.text),
          `Banned term in ${entry.path}`
        ).toBeNull();
        expect(
          DISPUTED_VERSE_RE.test(entry.text),
          `Disputed verse in ${entry.path}`
        ).toBe(false);
      }
    }
  });
});
