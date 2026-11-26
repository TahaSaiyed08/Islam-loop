import fs from "node:fs";
import path from "node:path";

import placement from "@/content/placement.json";

import { type Catalog, buildCatalog } from "./content";

const CONTENT_DIR = path.join(process.cwd(), "content");
const TIER_FILE_RE = /^tier-(\d+)\.json$/;

function loadRawTiers(): unknown[] {
  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((name) => TIER_FILE_RE.test(name))
    .sort((a, b) => {
      const na = Number(TIER_FILE_RE.exec(a)![1]);
      const nb = Number(TIER_FILE_RE.exec(b)![1]);
      return na - nb;
    });
  if (files.length === 0) {
    throw new Error(`No tier-*.json files found in ${CONTENT_DIR}`);
  }
  return files.map((file) =>
    JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, file), "utf8"))
  );
}

export const RAW_PLACEMENT: unknown = placement;

let cached: Catalog | null = null;

/** Loaded once at build time; returns only PREVIEW / APPROVED lessons. */
export function getCatalog(): Catalog {
  cached ??= buildCatalog(loadRawTiers(), RAW_PLACEMENT);
  return cached;
}
