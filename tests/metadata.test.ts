import fs from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { generateMetadata as generateSettingsMeta } from "@/app/(main)/settings/page";
import {
  contentType as appleContentType,
  size as appleSize,
} from "@/app/apple-icon";
import { generateMetadata as generateLessonMeta } from "@/app/lesson/[slug]/page";
import manifest from "@/app/manifest";
import {
  alt as ogAlt,
  contentType as ogContentType,
  size as ogSize,
} from "@/app/opengraph-image";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { findBanned } from "@/lib/banned";
import { getCatalog } from "@/lib/catalog";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

const ORIGINAL_ENV = { ...process.env };
const DISPUTED_VERSE_RE = /\b(?:33:33|5:55|5:67)\b/;

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

function loadDraftSlugs(): string[] {
  const catalog = getCatalog();
  const visible = new Set(catalog.lessons.map((l) => l.slug));
  const contentDir = path.join(process.cwd(), "content");
  const drafts: string[] = [];

  for (const file of fs.readdirSync(contentDir)) {
    if (!/^tier-\d+\.json$/.test(file)) continue;
    const raw = JSON.parse(
      fs.readFileSync(path.join(contentDir, file), "utf8")
    ) as { lessons?: Array<{ slug: string }> };
    for (const l of raw.lessons ?? []) {
      if (!visible.has(l.slug)) drafts.push(l.slug);
    }
  }
  return drafts;
}

describe("SEO & static export metadata routes", () => {
  it("sitemap includes public routes and verified lessons, excludes /settings and DRAFTs", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    delete process.env.DEPLOY_TARGET;
    delete process.env.BASE_PATH;

    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    const catalog = getCatalog();

    for (const route of [
      "https://example.org/",
      "https://example.org/learn",
      "https://example.org/review",
      "https://example.org/glossary",
      "https://example.org/placement",
      "https://example.org/sources",
      "https://example.org/about",
    ]) {
      expect(urls).toContain(route);
    }

    expect(urls).not.toContain("https://example.org/settings");
    for (const lesson of catalog.lessons) {
      expect(urls).toContain(`https://example.org/lesson/${lesson.slug}`);
    }
    for (const draftSlug of loadDraftSlugs()) {
      expect(urls).not.toContain(`https://example.org/lesson/${draftSlug}`);
    }
  });

  it("sitemap aligns with DEPLOY_TARGET=static and BASE_PATH without double slashes", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    process.env.DEPLOY_TARGET = "static";
    process.env.BASE_PATH = "/roadmap";

    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain("https://example.org/roadmap/");
    expect(urls).toContain("https://example.org/roadmap/learn/");
    expect(urls).toContain("https://example.org/roadmap/review/");
    expect(urls).toContain("https://example.org/roadmap/glossary/");
    expect(urls).toContain("https://example.org/roadmap/lesson/1.1.1/");
    for (const url of urls) {
      const parsed = new URL(url);
      expect(parsed.pathname).not.toContain("//");
    }
  });

  it("robots and manifest honor BASE_PATH and disallow /settings", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    process.env.DEPLOY_TARGET = "static";
    process.env.BASE_PATH = "/roadmap";

    const r = robots();
    expect(r.sitemap).toBe("https://example.org/roadmap/sitemap.xml");
    expect(r.rules).toEqual({
      userAgent: "*",
      allow: "/roadmap/",
      disallow: ["/roadmap/settings"],
    });

    const m = manifest();
    expect(m.name).toBe(SITE_NAME);
    expect(m.start_url).toBe("/roadmap/");
    expect(m.scope).toBe("/roadmap/");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toBe("#0f4a4d");
    expect(m.icons?.map((i) => i.src)).toEqual([
      "/roadmap/icon.svg",
      "/roadmap/apple-icon",
    ]);
  });

  it("contains zero banned terms, disputed verses, or forbidden source references in site copy and docs", () => {
    const forbiddenRefRe = new RegExp(["sis", "tani"].join(""), "i");
    for (const text of [SITE_NAME, SITE_TAGLINE, SITE_DESCRIPTION]) {
      expect(findBanned(text)).toBeNull();
      expect(DISPUTED_VERSE_RE.test(text)).toBe(false);
      expect(forbiddenRefRe.test(text)).toBe(false);
    }

    const files = [
      "app/layout.tsx",
      "app/manifest.ts",
      "app/opengraph-image.tsx",
      "app/apple-icon.tsx",
      "app/sitemap.ts",
      "app/robots.ts",
      "app/(marketing)/layout.tsx",
      "app/(marketing)/header.tsx",
      "app/(marketing)/footer.tsx",
      "app/(marketing)/page.tsx",
      "app/(main)/sources/page.tsx",
      "app/(main)/about/page.tsx",
      "app/(main)/learn/page.tsx",
      "app/(main)/review/page.tsx",
      "app/(main)/glossary/page.tsx",
      "app/(main)/settings/page.tsx",
      "app/placement/page.tsx",
      "app/lesson/[slug]/page.tsx",
      "README.md",
      "docs/DEPLOY_VERCEL.md",
    ];

    for (const rel of files) {
      const content = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      expect(findBanned(content), `Banned term in ${rel}`).toBeNull();
      expect(DISPUTED_VERSE_RE.test(content), `Disputed verse in ${rel}`).toBe(
        false
      );
      expect(
        forbiddenRefRe.test(content),
        `Forbidden reference in ${rel}`
      ).toBe(false);
    }
  });

  it("settings metadata sets robots noindex/nofollow and lesson metadata returns {} for DRAFT/unknown slugs", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    delete process.env.DEPLOY_TARGET;
    delete process.env.BASE_PATH;

    const parent = Promise.resolve({}) as never;
    const settingsMeta = await generateSettingsMeta({}, parent);
    expect(settingsMeta.robots).toEqual({ index: false, follow: false });

    const missingMeta = await generateLessonMeta(
      { params: Promise.resolve({ slug: "99.99.99" }) },
      parent
    );
    expect(missingMeta).toEqual({});

    const drafts = loadDraftSlugs();
    expect(drafts.length).toBeGreaterThan(0);
    const draftMeta = await generateLessonMeta(
      { params: Promise.resolve({ slug: drafts[0] }) },
      parent
    );
    expect(draftMeta).toEqual({});

    const firstVisible = getCatalog().lessons[0];
    const visibleMeta = await generateLessonMeta(
      { params: Promise.resolve({ slug: firstVisible.slug }) },
      parent
    );
    expect(visibleMeta.alternates?.canonical).toBe(
      `/lesson/${firstVisible.slug}`
    );
    expect(visibleMeta.openGraph?.url).toBe(
      `https://example.org/lesson/${firstVisible.slug}`
    );
  });

  it("root metadata honors BASE_PATH for openGraph, twitter, and apple icons and exports valid image dimensions", async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    process.env.DEPLOY_TARGET = "static";
    process.env.BASE_PATH = "/roadmap/";

    const { metadata: rootMeta } = await import("@/app/layout");
    expect(rootMeta.metadataBase).toBeInstanceOf(URL);
    expect(rootMeta.openGraph?.images).toEqual([
      {
        url: "https://example.org/roadmap/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
      },
    ]);
    expect(rootMeta.twitter?.images).toEqual([
      "https://example.org/roadmap/opengraph-image",
    ]);
    expect(rootMeta.icons).toEqual({
      icon: "/roadmap/icon.svg",
      apple: [
        {
          url: "/roadmap/apple-icon",
          sizes: "180x180",
          type: "image/png",
        },
      ],
    });

    expect(ogSize).toEqual({ width: 1200, height: 630 });
    expect(ogContentType).toBe("image/png");
    expect(ogAlt).toContain(SITE_NAME);
    expect(appleSize).toEqual({ width: 180, height: 180 });
    expect(appleContentType).toBe("image/png");
  });

  it("next.config.ts normalizes BASE_PATH in static/normal modes and escapes JSON-LD scripts", async () => {
    vi.resetModules();
    process.env.DEPLOY_TARGET = "static";
    process.env.BASE_PATH = "/roadmap/";
    const staticCfg = (await import("@/next.config")).default;
    expect(staticCfg.output).toBe("export");
    expect(staticCfg.trailingSlash).toBe(true);
    expect(staticCfg.basePath).toBe("/roadmap");

    vi.resetModules();
    process.env.DEPLOY_TARGET = "static";
    process.env.BASE_PATH = "/";
    const rootStaticCfg = (await import("@/next.config")).default;
    expect(rootStaticCfg.basePath).toBeUndefined();

    vi.resetModules();
    delete process.env.DEPLOY_TARGET;
    delete process.env.BASE_PATH;
    const normalCfg = (await import("@/next.config")).default;
    expect(normalCfg.output).toBeUndefined();
    expect(typeof normalCfg.headers).toBe("function");
    const hdrs = await normalCfg.headers!();
    expect(hdrs[0]?.headers.map((h) => h.key)).toContain(
      "X-Content-Type-Options"
    );

    const layoutSrc = fs.readFileSync(
      path.join(process.cwd(), "app/layout.tsx"),
      "utf8"
    );
    const lessonSrc = fs.readFileSync(
      path.join(process.cwd(), "app/lesson/[slug]/page.tsx"),
      "utf8"
    );
    expect(layoutSrc).toContain('.replace(/</g, "\\\\u003c")');
    expect(lessonSrc).toContain('.replace(/</g, "\\\\u003c")');
  });
});
