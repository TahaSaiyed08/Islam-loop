import { afterEach, describe, expect, it } from "vitest";

import {
  canonicalPath,
  canonicalUrl,
  getBasePath,
  siteUrl,
  withBasePath,
} from "@/lib/site";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("site helpers", () => {
  it("resolves siteUrl from env vars and strips trailing slashes", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    expect(siteUrl()).toBe("http://localhost:3000");

    process.env.VERCEL_PROJECT_PRODUCTION_URL = "roadmap.example.com/";
    expect(siteUrl()).toBe("https://roadmap.example.com");

    process.env.NEXT_PUBLIC_SITE_URL = "https://learn.example.org///";
    expect(siteUrl()).toBe("https://learn.example.org");
  });

  it("normalizes getBasePath and withBasePath", () => {
    delete process.env.BASE_PATH;
    expect(getBasePath()).toBe("");
    expect(withBasePath("/")).toBe("/");
    expect(withBasePath("/learn")).toBe("/learn");

    process.env.BASE_PATH = "roadmap/";
    expect(getBasePath()).toBe("/roadmap");
    expect(withBasePath("/")).toBe("/roadmap/");
    expect(withBasePath("/learn")).toBe("/roadmap/learn");
    expect(withBasePath("/learn?tier=2#top")).toBe("/roadmap/learn?tier=2#top");
    expect(withBasePath("/roadmap/learn")).toBe("/roadmap/learn");
    expect(withBasePath("https://tanzil.net")).toBe("https://tanzil.net");
  });

  it("formats canonicalPath and canonicalUrl for normal vs static builds", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    delete process.env.DEPLOY_TARGET;
    delete process.env.BASE_PATH;

    expect(canonicalPath("/")).toBe("/");
    expect(canonicalPath("/learn/")).toBe("/learn");
    expect(canonicalPath("/lesson/1.1.1")).toBe("/lesson/1.1.1");
    expect(canonicalUrl("/glossary")).toBe("https://example.org/glossary");

    process.env.DEPLOY_TARGET = "static";
    expect(canonicalPath("/")).toBe("/");
    expect(canonicalPath("/learn")).toBe("/learn/");
    expect(canonicalPath("/lesson/1.1.1")).toBe("/lesson/1.1.1/");
    expect(canonicalPath("/sitemap.xml")).toBe("/sitemap.xml");
    expect(canonicalUrl("/lesson/1.1.1")).toBe(
      "https://example.org/lesson/1.1.1/"
    );

    process.env.BASE_PATH = "/roadmap";
    expect(canonicalPath("/")).toBe("/roadmap/");
    expect(canonicalPath("/learn")).toBe("/roadmap/learn/");
    expect(canonicalPath("/lesson/1.1.1")).toBe("/roadmap/lesson/1.1.1/");
    expect(canonicalPath("/robots.txt")).toBe("/roadmap/robots.txt");

    delete process.env.DEPLOY_TARGET;
    expect(canonicalPath("/")).toBe("/roadmap");
    expect(canonicalPath("/learn/")).toBe("/roadmap/learn");
  });

  it("handles root/slash/whitespace BASE_PATH, http:// Vercel URL, relative paths, and query+hash in static canonicals", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
    process.env.DEPLOY_TARGET = "static";

    process.env.BASE_PATH = "/";
    expect(getBasePath()).toBe("");
    expect(canonicalPath("/")).toBe("/");

    process.env.BASE_PATH = "   ";
    expect(getBasePath()).toBe("");

    process.env.BASE_PATH = "///roadmap///";
    expect(getBasePath()).toBe("/roadmap");
    expect(canonicalUrl("/learn?tier=14#top")).toBe(
      "https://example.org/roadmap/learn/?tier=14#top"
    );
    expect(withBasePath("glossary")).toBe("/roadmap/glossary");

    delete process.env.NEXT_PUBLIC_SITE_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "http://preview.example.com/";
    expect(siteUrl()).toBe("https://preview.example.com");
  });
});
