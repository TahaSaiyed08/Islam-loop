export const SITE_NAME = "The Roadmap";
export const SITE_TAGLINE =
  "Learn Islam through the Qur'an and the teachings of the Prophet and his family.";
export const SITE_DESCRIPTION =
  "Free, short lessons on Islam drawn from the Qur'an and the teachings of the Prophet and his family. Every quote is sourced and checked.";

export const BASE_REPO_URL = "https://github.com/sanidhyy/duolingo-clone";

/** Absolute site origin (no trailing slash) for metadata, sitemap, and structured data. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) {
    const clean = vercel.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    if (clean) return `https://${clean}`;
  }
  return "http://localhost:3000";
}

/** Normalized BASE_PATH ("" or "/subpath" with no trailing slash). */
export function getBasePath(): string {
  const raw = process.env.BASE_PATH?.trim() ?? "";
  const stripped = raw.replace(/^\/+|\/+$/g, "");
  return stripped ? `/${stripped}` : "";
}

function splitPathSuffix(input: string): { pathname: string; suffix: string } {
  const match = /[?#]/.exec(input);
  if (!match) return { pathname: input, suffix: "" };
  return {
    pathname: input.slice(0, match.index),
    suffix: input.slice(match.index),
  };
}

/** Prepends normalized BASE_PATH when configured; leaves external URLs untouched. */
export function withBasePath(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const { pathname, suffix } = splitPathSuffix(path);
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const base = getBasePath();
  if (!base) return `${normalized}${suffix}`;
  if (normalized === base || normalized.startsWith(`${base}/`)) {
    return `${normalized}${suffix}`;
  }
  if (normalized === "/") return `${base}/${suffix}`;
  return `${base}${normalized}${suffix}`;
}

/**
 * Formats a path consistently for normal Next.js builds vs DEPLOY_TARGET=static
 * (where trailingSlash: true is enabled), including optional BASE_PATH.
 */
export function canonicalPath(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const { pathname, suffix } = splitPathSuffix(path);
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const isStatic = process.env.DEPLOY_TARGET === "static";
  const base = getBasePath();

  // Strip base temporarily if already present so trailing-slash normalization is consistent.
  let route = normalized;
  if (base && (route === base || route.startsWith(`${base}/`))) {
    route = route.slice(base.length) || "/";
  }

  let target: string;
  if (isStatic) {
    if (
      route === "/" ||
      route.endsWith("/") ||
      /\.[a-zA-Z]{2,}$/.test(route)
    ) {
      target = route;
    } else {
      target = `${route}/`;
    }
  } else {
    target = route === "/" ? "/" : route.replace(/\/+$/, "") || "/";
  }

  if (target === "/") {
    const root = base ? (isStatic ? `${base}/` : base) : "/";
    return `${root}${suffix}`;
  }

  return `${base}${target}${suffix}`;
}

/** Full canonical URL combining siteUrl() and canonicalPath(path). */
export function canonicalUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl()}${canonicalPath(path)}`;
}

export const MECHANIC_LABEL: Record<string, string> = {
  scenario_dilemma: "Scenario",
  verse_decoder: "Decode",
  timeline_builder: "Put in order",
  root_word_match: "Word match",
  boss_checkpoint: "Checkpoint",
};
