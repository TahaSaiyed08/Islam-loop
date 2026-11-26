import { describe, expect, it } from "vitest";

import { findBanned } from "@/lib/banned";
import { getCatalog } from "@/lib/catalog";
import { GLOSSARY_CATEGORIES, GLOSSARY_TERMS } from "@/lib/glossary";

const DISPUTED_VERSE_RE = /\b(?:33:33|5:55|5:67)\b/;

describe("GLOSSARY_TERMS", () => {
  it("contains a curated set of 15-25 scholarly terms with valid fields", () => {
    expect(GLOSSARY_TERMS.length).toBeGreaterThanOrEqual(15);
    expect(GLOSSARY_TERMS.length).toBeLessThanOrEqual(25);

    const ids = new Set(GLOSSARY_TERMS.map((t) => t.id));
    const names = new Set(GLOSSARY_TERMS.map((t) => t.term));
    expect(ids.size).toBe(GLOSSARY_TERMS.length);
    expect(names.size).toBe(GLOSSARY_TERMS.length);

    const validCategories = new Set<string>(GLOSSARY_CATEGORIES);
    for (const item of GLOSSARY_TERMS) {
      expect(item.id.trim().length).toBeGreaterThan(0);
      expect(item.term.trim().length).toBeGreaterThan(0);
      expect(item.transliteration.trim().length).toBeGreaterThan(0);
      expect(validCategories.has(item.category)).toBe(true);
      expect(item.definition.trim().length).toBeGreaterThan(20);
      expect(item.relatedSlugs.length).toBeGreaterThan(0);
    }
  });

  it("contains zero banned terms and zero disputed verses", () => {
    for (const item of GLOSSARY_TERMS) {
      const fields = [
        item.id,
        item.term,
        item.transliteration,
        item.arabicOptional ?? "",
        item.category,
        item.definition,
        item.note ?? "",
      ];
      for (const text of fields) {
        expect(findBanned(text)).toBeNull();
        expect(DISPUTED_VERSE_RE.test(text)).toBe(false);
      }
    }
  });

  it("links only to verified, visible, non-checkpoint lessons in the catalog", () => {
    const catalog = getCatalog();
    for (const item of GLOSSARY_TERMS) {
      for (const slug of item.relatedSlugs) {
        const lesson = catalog.bySlug.get(slug);
        expect(lesson, `Missing lesson ${slug} for term ${item.id}`).toBeDefined();
        expect(lesson?.isCheckpoint).toBe(false);
        expect(lesson?.status).not.toBe("DRAFT");
      }
    }
  });
});
