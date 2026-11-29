import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { findBanned } from "../../lib/banned";
import { lessonToChallenges } from "../../lib/challenges";
import type { Catalog, CatalogTier, PlayableLesson } from "../../lib/content";
import { visibleText } from "../helpers";

export const PROGRESS_STORAGE_KEY = "the-roadmap:progress:v1";
export const THEME_STORAGE_KEY = "the-roadmap-theme";
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

export const DESKTOP_VIEWPORT = { width: 1280, height: 800 } as const;
export const MOBILE_VIEWPORT = { width: 360, height: 740 } as const;
export const MOBILE_TALL_VIEWPORT = { width: 360, height: 800 } as const;

export type ProgressSeed = {
  completed?: string[];
  points?: number;
  streak?: { count: number; lastDay: string | null };
  placement?: {
    startTier: number;
    answeredAt: string;
    skipped: boolean;
  } | null;
  dailyGoalXp?: number;
  today?: { date: string; xp: number; lessons: number };
  lessonStats?: Record<
    string,
    { bestAccuracy: number; attempts: number; lastPracticedAt: string }
  >;
  missedSlugs?: string[];
  bookmarks?: string[];
};

export type StoredProgress = {
  completed: string[];
  points: number;
  streak: { count: number; lastDay: string | null };
  placement: {
    startTier: number;
    answeredAt: string;
    skipped: boolean;
  } | null;
  dailyGoalXp?: number;
  today?: { date: string; xp: number; lessons: number };
  lessonStats?: Record<
    string,
    { bestAccuracy: number; attempts: number; lastPracticedAt: string }
  >;
  missedSlugs?: string[];
  bookmarks?: string[];
};

/** Attaches pageerror and console.error collectors; returns mutable error list. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

/** Waits for hydration marker when rendered on interactive pages, else <main>. */
export async function waitForHydrated(page: Page): Promise<void> {
  const marker = page.locator("[data-hydrated]");
  if ((await marker.count()) > 0) {
    await expect(page.locator('[data-hydrated="true"]').first()).toBeVisible();
  } else {
    await expect(page.locator("main").first()).toBeVisible();
  }
}

/** Clears localStorage in a reload-safe way without unguarded addInitScript. */
export async function clearClientState(page: Page): Promise<void> {
  if (page.url() === "about:blank") {
    await page.goto("/");
  }
  await page.evaluate(() => {
    localStorage.clear();
  });
}

/** Computes local calendar YYYY-MM-DD in the browser's timezone. */
export async function browserDayKey(
  page: Page,
  offsetDays = 0
): Promise<string> {
  if (page.url() === "about:blank") {
    await page.goto("/");
  }
  return page.evaluate((delta) => {
    const now = new Date();
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + delta
    );
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, offsetDays);
}

/** Reload-safe localStorage seeding for progress state. */
export async function seedProgress(
  page: Page,
  patch: ProgressSeed
): Promise<void> {
  if (page.url() === "about:blank") {
    await page.goto("/");
  }
  await page.evaluate(
    ({ key, seed }) => {
      const defaults = {
        completed: [],
        points: 0,
        streak: { count: 0, lastDay: null },
        placement: null,
        dailyGoalXp: 20,
        today: { date: "", xp: 0, lessons: 0 },
        lessonStats: {},
        missedSlugs: [],
        bookmarks: [],
      };
      const payload = { ...defaults, ...seed };
      localStorage.setItem(key, JSON.stringify(payload));
    },
    { key: PROGRESS_STORAGE_KEY, seed: patch }
  );
}

/** Seeds an arbitrary raw string into the progress key (e.g. legacy or malformed JSON). */
export async function seedRawProgress(page: Page, raw: string): Promise<void> {
  if (page.url() === "about:blank") {
    await page.goto("/");
  }
  await page.evaluate(
    ({ key, value }) => {
      localStorage.setItem(key, value);
    },
    { key: PROGRESS_STORAGE_KEY, value: raw }
  );
}

/** Reads and parses the stored progress JSON from localStorage. */
export async function readStoredProgress(
  page: Page
): Promise<StoredProgress | null> {
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    PROGRESS_STORAGE_KEY
  );
  if (!raw) return null;
  return JSON.parse(raw) as StoredProgress;
}

/** Reads stored theme mode from localStorage. */
export async function readStoredTheme(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY);
}

/** Normalizes paths across normal Next.js and trailingSlash static export builds. */
export function normalizePath(urlOrPath: string): string {
  const basePrefix = (process.env.BASE_PATH ?? "").replace(/\/+$/, "");
  let pathname = urlOrPath;
  try {
    if (/^https?:\/\//i.test(urlOrPath)) {
      pathname = new URL(urlOrPath).pathname;
    }
  } catch {
    pathname = urlOrPath;
  }
  if (basePrefix && pathname.startsWith(basePrefix)) {
    pathname = pathname.slice(basePrefix.length) || "/";
  }
  const stripped = pathname.replace(/\/+$/, "");
  return stripped === "" ? "/" : stripped;
}

/** Builds a RegExp that matches a route with or without trailing slash. */
export function routeRegex(routePath: string): RegExp {
  const clean = normalizePath(routePath);
  if (clean === "/") return /\/$/;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${escaped}\\/?$`);
}

/** Converts an absolute or relative app URL into a baseURL-relative pathname + search string. */
export function toAppRelativeUrl(rawUrl: string): string {
  const u = new URL(rawUrl, "http://localhost:3100");
  return `${u.pathname}${u.search}`;
}

/** Extracts normalized paths from XML <loc> tags in sitemap.xml. */
export function extractSitemapPaths(xml: string): string[] {
  const paths: string[] = [];
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    paths.push(normalizePath(match[1].trim()));
  }
  return paths;
}

/** Returns the first non-checkpoint visible lesson in Tier 1 (or catalog). */
export function getFirstRegularLesson(catalog: Catalog): PlayableLesson {
  const firstTier = catalog.tiers.find((t) =>
    t.lessons.some((l) => !l.isCheckpoint)
  );
  const found = firstTier?.lessons.find((l) => !l.isCheckpoint);
  if (!found) {
    throw new Error("No visible regular lesson found in catalog");
  }
  return found;
}

/** Returns all visible regular (non-checkpoint) lessons in a given tier. */
export function getRegularLessonsInTier(
  catalog: Catalog,
  tierNumber: number
): PlayableLesson[] {
  const tier = catalog.tiers.find((t) => t.tier === tierNumber);
  if (!tier) return [];
  return tier.lessons.filter((l) => !l.isCheckpoint);
}

/** Returns a visible lesson containing a primary SourceCard. */
export function getPrimarySourceLesson(catalog: Catalog): PlayableLesson {
  const found = catalog.lessons.find((l) =>
    l.sources.some((s) => s.role === "primary")
  );
  if (!found) {
    throw new Error("No visible lesson with a primary source found");
  }
  return found;
}

/** Returns the first visible ORDER lesson dynamically from the catalog. */
export function getOrderLesson(catalog: Catalog): PlayableLesson {
  const found = catalog.lessons.find((l) =>
    l.questions.some((q) => q.type === "order")
  );
  if (!found) {
    throw new Error("No visible ORDER lesson found in catalog");
  }
  return found;
}

/** Returns visible tiers beyond Tier 10 dynamically. */
export function getTiersBeyond10(catalog: Catalog): CatalogTier[] {
  return catalog.tiers.filter((t) => t.tier > 10 && t.lessons.length > 0);
}

/** Dynamically discovers DRAFT/unverified slugs by reading content/tier-*.json read-only. */
export function discoverDraftSlugs(catalog: Catalog): string[] {
  const contentDir = path.resolve(process.cwd(), "content");
  if (!fs.existsSync(contentDir)) return [];
  const files = fs
    .readdirSync(contentDir)
    .filter((f) => /^tier-\d+\.json$/.test(f))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] ?? 0);
      const nb = Number(b.match(/\d+/)?.[0] ?? 0);
      return na - nb;
    });
  const drafts: string[] = [];
  for (const file of files) {
    const raw = JSON.parse(
      fs.readFileSync(path.join(contentDir, file), "utf8")
    ) as {
      lessons?: Array<{
        slug?: string;
        status?: string;
        verification?: { passed?: boolean };
      }>;
    };
    for (const lesson of raw.lessons ?? []) {
      if (
        typeof lesson.slug === "string" &&
        !catalog.bySlug.has(lesson.slug) &&
        (lesson.status === "DRAFT" || !lesson.verification?.passed)
      ) {
        drafts.push(lesson.slug);
      }
    }
  }
  return drafts;
}

/** Reads /learn DOM to collect all rendered lesson slugs cleanly. */
export async function findVisibleDomLessonSlugs(page: Page): Promise<string[]> {
  return page.locator('a[href*="/lesson/"]').evaluateAll((els) => {
    const slugs: string[] = [];
    for (const el of els) {
      const href = el.getAttribute("href") ?? "";
      const m = href.match(/\/lesson\/([^/?#]+)/);
      if (m && !slugs.includes(m[1])) slugs.push(m[1]);
    }
    return slugs;
  });
}

/** Dismisses the "Practice lesson" modal if revisiting a completed lesson. */
export async function dismissPracticeModalIfOpen(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog", { name: /practice lesson/i });
  const appeared = await dialog
    .waitFor({ state: "visible", timeout: 1000 })
    .then(
      () => true,
      () => false
    );
  if (appeared) {
    await dialog.getByRole("button", { name: /i understand/i }).click();
    await expect(dialog).toBeHidden();
  }
}

export type LessonPlayOptions = {
  accuracy?: "all-correct" | "all-wrong" | "first-wrong";
  peekSourceOnFirstQuestion?: boolean;
  openHintOnFirstQuestion?: boolean;
  bookmarkOnSource?: boolean;
  dismissPracticeModal?: boolean;
  expectComboBadge?: boolean;
};

/**
 * Plays a visible lesson end-to-end through the real UI.
 * Uses semantic locators with existing testid anchors for deterministic SELECT/ORDER steps.
 */
export async function playLessonFlow(
  page: Page,
  lesson: PlayableLesson,
  options: LessonPlayOptions = {}
): Promise<{
  totalQuestions: number;
  correctCount: number;
  peekOpened: boolean;
  hintOpened: boolean;
  bookmarked: boolean;
}> {
  const {
    accuracy = "all-correct",
    peekSourceOnFirstQuestion = false,
    openHintOnFirstQuestion = false,
    bookmarkOnSource = false,
    dismissPracticeModal = true,
    expectComboBadge = false,
  } = options;

  await page.goto(`/lesson/${lesson.slug}`);
  await waitForHydrated(page);
  if (dismissPracticeModal) {
    await dismissPracticeModalIfOpen(page);
  }

  const challenges = lessonToChallenges(lesson);
  let questionIndex = 0;
  let correctCount = 0;
  let consecutiveCorrect = 0;
  let peekOpened = false;
  let hintOpened = false;
  let bookmarked = false;

  for (const c of challenges) {
    if (c.type === "SOURCE") {
      if (bookmarkOnSource && !bookmarked && c.source) {
        await toggleBookmarkControl(page);
        bookmarked = true;
      }
      await page.getByTestId("continue").click();
      continue;
    }

    const answerRight =
      accuracy === "all-correct" ||
      (accuracy === "first-wrong" && questionIndex > 0);

    if (questionIndex === 0 && peekSourceOnFirstQuestion) {
      await openAndVerifyPeekSource(page, lesson);
      peekOpened = true;
    }

    if (questionIndex === 0 && openHintOnFirstQuestion) {
      await openHintControl(page);
      hintOpened = true;
    }

    if (c.type === "SELECT") {
      const correctIdx = c.options.findIndex((o) => o.correct);
      const targetIdx = answerRight ? correctIdx : (correctIdx + 1) % 3;
      await page.getByTestId(`option-${targetIdx}`).click();
    } else {
      const order = answerRight
        ? c.items.map((_, i) => i)
        : c.items.map((_, i) => c.items.length - 1 - i);
      for (const idx of order) {
        await page.getByTestId(`pool-${idx}`).click();
      }
    }

    await page.getByTestId("check").click();
    await expect(page.getByTestId("footer")).toHaveAttribute(
      "data-status",
      answerRight ? "correct" : "wrong"
    );
    if (answerRight) {
      correctCount++;
      consecutiveCorrect++;
    } else {
      consecutiveCorrect = 0;
    }
    if (expectComboBadge && consecutiveCorrect === 2) {
      const comboBadge = page
        .getByTestId("lesson-combo")
        .or(page.getByRole("status").filter({ hasText: /in a row|combo/i }));
      await expect(comboBadge.first()).toBeVisible();
      await expect(comboBadge.first()).toHaveAttribute("role", "status");
    }
    questionIndex++;
    await page.getByTestId("continue").click();
  }

  await expect(page.getByTestId("lesson-done")).toBeVisible();
  return {
    totalQuestions: questionIndex,
    correctCount,
    peekOpened,
    hintOpened,
    bookmarked,
  };
}

/** Finds and clicks the visible bookmark / save-quote button in a lesson. */
export async function toggleBookmarkControl(page: Page): Promise<Locator> {
  const btn = page
    .getByRole("button", { name: /bookmark|save quote|saved/i })
    .filter({ visible: true })
    .first();
  await expect(btn).toBeVisible();
  await btn.click();
  return btn;
}

/** Opens the in-lesson "View source" peek drawer/modal, asserts quote & citation, and closes it. */
export async function openAndVerifyPeekSource(
  page: Page,
  lesson: PlayableLesson
): Promise<void> {
  const trigger = page
    .getByRole("button", { name: /view source|peek source/i })
    .filter({ visible: true })
    .first();
  await expect(trigger).toBeVisible();
  await trigger.click();

  const primary =
    lesson.sources.find((s) => s.role === "primary") ?? lesson.sources[0];
  const dialog = page.getByRole("dialog");
  const dialogVisible = await dialog
    .first()
    .waitFor({ state: "visible", timeout: 1000 })
    .then(
      () => true,
      () => false
    );
  if (dialogVisible) {
    if (primary) {
      await expect(dialog.first()).toContainText(primary.quote.slice(0, 24));
      await expect(dialog.first()).toContainText(primary.locator);
    }
    const closeBtn = dialog
      .first()
      .getByRole("button", { name: /close|dismiss|done/i });
    if ((await closeBtn.count()) > 0) {
      await closeBtn.first().click();
    } else {
      await page.keyboard.press("Escape");
    }
    await expect(dialog.first()).toBeHidden();
  } else {
    if (primary) {
      await expect(page.locator("main")).toContainText(
        primary.quote.slice(0, 24)
      );
    }
    await trigger.click();
  }
}

/** Opens the gentle non-penalizing Hint toggle in a lesson question step and verifies visible hint output. */
export async function openHintControl(page: Page): Promise<void> {
  const btn = page
    .getByRole("button", { name: /hint/i })
    .filter({ visible: true })
    .first();
  await expect(btn).toBeVisible();

  const hadAriaExpanded = (await btn.getAttribute("aria-expanded")) !== null;
  const getVisibleNonButtonMainText = () =>
    page
      .locator("main")
      .first()
      .evaluate((root) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const parts: string[] = [];
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const parent = node.parentElement;
          if (!parent || parent.closest("button")) continue;
          const style = window.getComputedStyle(parent);
          if (style.display === "none" || style.visibility === "hidden") {
            continue;
          }
          const txt = (node.textContent ?? "").trim();
          if (txt) parts.push(txt);
        }
        return parts.join(" ");
      });

  const beforeText = await getVisibleNonButtonMainText();
  await btn.click();

  await expect
    .poll(
      async () => {
        if (hadAriaExpanded) {
          const expanded = await btn.getAttribute("aria-expanded");
          if (expanded !== "true") return false;
        }
        const ctrlId = await btn.getAttribute("aria-controls");
        if (ctrlId) {
          const ctrlEl = page.locator(`[id="${ctrlId.replace(/"/g, '\\"')}"]`);
          if (
            (await ctrlEl.count()) > 0 &&
            (await ctrlEl.first().isVisible()) &&
            ((await ctrlEl.first().textContent()) ?? "").trim().length > 0
          ) {
            return true;
          }
        }
        const hintContainer = page
          .locator(
            '[data-testid*="hint" i]:not(button), [role="note"], [role="dialog"], [role="region"][aria-label*="hint" i]'
          )
          .filter({ visible: true });
        if (
          (await hintContainer.count()) > 0 &&
          ((await hintContainer.first().textContent()) ?? "").trim().length > 0
        ) {
          return true;
        }
        const afterText = await getVisibleNonButtonMainText();
        return afterText !== beforeText && afterText.length > beforeText.length;
      },
      { timeout: 2000 }
    )
    .toBe(true);
}

/** Plays the placement quiz end-to-end via UI and returns resulting startTier. */
export async function completePlacementViaUI(
  page: Page,
  mode: "all-correct" | "all-wrong" | "partial",
  catalog: Catalog
): Promise<number> {
  const qs = catalog.placement;
  expect(qs.length).toBeGreaterThan(0);

  await page.goto("/placement");
  await waitForHydrated(page);
  await page.getByTestId("continue").click();

  const firstTier = qs[0]?.tier ?? 1;
  let failedOnce = false;

  for (let i = 0; i < qs.length; i++) {
    const q = qs[i];
    let pickCorrect = mode === "all-correct";
    if (mode === "partial") {
      if (q.tier === firstTier && !failedOnce) {
        pickCorrect = true;
      } else if (!failedOnce) {
        pickCorrect = false;
        failedOnce = true;
      } else {
        pickCorrect = false;
      }
    }
    const idx = pickCorrect ? q.correct : (q.correct + 1) % 3;
    await page.getByTestId(`option-${idx}`).click();
    await page.getByTestId("check").click();
    await page.getByTestId("continue").click();
  }

  const result = page.getByTestId("placement-result");
  await expect(result).toBeVisible();
  const tierAttr = await result.getAttribute("data-start-tier");
  if (!tierAttr) throw new Error("Missing data-start-tier on placement result");
  return Number(tierAttr);
}

/**
 * Answers all questions in an active /review Smart Review session by matching
 * visible question prompts against verified catalog questions (no lib/review import).
 */
export async function completeReviewSessionViaUI(
  page: Page,
  catalog: Catalog,
  options: { right?: boolean; maxSteps?: number } = {}
): Promise<number> {
  const { right = true, maxSteps = 10 } = options;

  const radioLoc = page.getByRole("radio");
  const poolLoc = page.locator('[data-testid^="pool-"]');
  const startBtn = page
    .getByRole("button", { name: /start review|begin review|practise/i })
    .filter({ visible: true })
    .first();
  if ((await radioLoc.count()) === 0 && (await poolLoc.count()) === 0) {
    const hasStart = await startBtn
      .waitFor({ state: "visible", timeout: 1000 })
      .then(
        () => true,
        () => false
      );
    if (hasStart) {
      await startBtn.click();
    }
  }

  const allQuestions = catalog.lessons.flatMap((l) => l.questions);
  let answered = 0;

  for (let step = 0; step < maxSteps; step++) {
    const headingTexts = (
      await page.locator("main h1, main h2, main h3").allTextContents()
    )
      .map((t) => t.trim())
      .filter((t) => t.length >= 8);
    const radioCount = await radioLoc.count();
    const poolCount = await poolLoc.count();

    if (radioCount === 0 && poolCount === 0) break;

    const matched = allQuestions.find((q) =>
      headingTexts.some(
        (promptText) =>
          promptText.length >= 8 &&
          (promptText.includes(q.prompt) ||
            q.prompt.includes(promptText.slice(0, 28)))
      )
    );

    if (radioCount > 0) {
      let targetIdx = 0;
      if (matched && matched.type === "select") {
        targetIdx = right ? matched.correct : (matched.correct + 1) % 3;
      } else {
        const optionTexts = await radioLoc.allInnerTexts();
        const selectMatch = allQuestions.find(
          (q) =>
            q.type === "select" &&
            q.options.every((opt) => optionTexts.some((t) => t.includes(opt)))
        );
        if (selectMatch && selectMatch.type === "select") {
          targetIdx = right
            ? selectMatch.correct
            : (selectMatch.correct + 1) % 3;
        }
      }
      await radioLoc.nth(targetIdx).click();
    } else if (poolCount > 0) {
      const count = await poolLoc.count();
      const poolTexts = await poolLoc.allInnerTexts();
      const orderMatch =
        matched && matched.type === "order"
          ? matched
          : allQuestions.find(
              (q) =>
                q.type === "order" &&
                q.items.length === poolTexts.length &&
                q.items.every((item) => poolTexts.some((t) => t.includes(item)))
            );
      if (orderMatch && orderMatch.type === "order") {
        const seq = right ? orderMatch.items : [...orderMatch.items].reverse();
        for (const text of seq) {
          await page
            .locator('[data-testid^="pool-"]')
            .filter({ hasText: text })
            .first()
            .click();
        }
      } else {
        const indices = Array.from({ length: count }, (_, i) => i);
        const order = right ? indices : indices.reverse();
        for (const i of order) {
          await page.getByTestId(`pool-${i}`).click();
        }
      }
    }

    const checkBtn = page
      .getByTestId("check")
      .or(page.getByRole("button", { name: /^check$/i }))
      .first();
    await checkBtn.click();

    const continueBtn = page
      .getByTestId("continue")
      .or(page.getByRole("button", { name: /^continue$/i }))
      .first();
    await continueBtn.click();
    answered++;

    const doneMarker = page.getByText(
      /review complete|all caught up|session complete|great job/i
    );
    if (
      (await doneMarker.count()) > 0 &&
      (await doneMarker.first().isVisible())
    ) {
      break;
    }
  }

  return answered;
}

/** Switches theme via visible toggle button or /settings radiogroup. */
export async function setThemeViaUI(
  page: Page,
  mode: "light" | "dark",
  via: "toggle" | "settings" = "toggle"
): Promise<void> {
  if (via === "settings") {
    await page.goto("/settings");
    await waitForHydrated(page);
    await page.getByTestId(`theme-${mode}`).click();
  } else {
    if (
      (await page
        .getByTestId("theme-toggle")
        .filter({ visible: true })
        .count()) === 0
    ) {
      await page.goto("/");
    }
    const toggle = page
      .getByTestId("theme-toggle")
      .filter({ visible: true })
      .first();
    await expect(toggle).toBeVisible();
    const isCurrentlyDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    if (
      (mode === "dark" && !isCurrentlyDark) ||
      (mode === "light" && isCurrentlyDark)
    ) {
      await toggle.click();
    }
  }
  if (mode === "dark") {
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  } else {
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  }
}

/** Asserts zero horizontal overflow at the current viewport. */
export async function expectNoHorizontalOverflow(
  page: Page,
  label?: string
): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(
    overflow,
    `${label ?? page.url()} overflows horizontally by ${overflow}px`
  ).toBeLessThanOrEqual(0);
}

/** Runs axe-core WCAG 2 A/AA audit and fails with readable violation summaries if any exist. */
export async function expectAxeClean(
  page: Page,
  contextLabel?: string
): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const formatted = results.violations.map(
    (v) =>
      `${v.id} (${v.impact ?? "unknown"}): ${v.help} -> ${v.nodes
        .map((n) => n.target.join(" "))
        .join(" | ")}`
  );
  expect(formatted, `Axe violations on ${contextLabel ?? page.url()}`).toEqual(
    []
  );
}

/** Checks visible text or raw HTML via visibleText() against lib/banned.ts. */
export function expectNoBannedText(
  textOrHtml: string,
  contextLabel: string,
  isHtml = false
): void {
  const content = isHtml ? visibleText(textOrHtml) : textOrHtml;
  const hit = findBanned(content);
  expect(hit, `Banned term "${hit}" found in ${contextLabel}`).toBeNull();
}

/** Returns the Glossary search input using resilient semantic locators. */
export function glossarySearchInput(page: Page): Locator {
  return page
    .getByRole("searchbox")
    .or(page.getByPlaceholder(/search/i))
    .first();
}

/** Returns the heading text of the first Glossary term card that holds a /lesson/ link. */
export async function getFirstGlossaryTermHeading(page: Page): Promise<string> {
  return page
    .locator("main")
    .first()
    .evaluate((mainEl) => {
      const link = mainEl.querySelector('a[href*="/lesson/"]');
      let cur: HTMLElement | null = link?.parentElement ?? null;
      while (cur && cur !== mainEl) {
        const heading = cur.querySelector("h2, h3");
        if (heading && heading.textContent?.trim()) {
          return heading.textContent.trim();
        }
        cur = cur.parentElement;
      }
      return mainEl.querySelector("h2, h3")?.textContent?.trim() ?? "";
    });
}

/** Returns the /learn search input using resilient semantic locators. */
export function learnSearchInput(page: Page): Locator {
  return page
    .getByRole("searchbox")
    .or(page.getByPlaceholder(/search/i))
    .first();
}

/** Selects the Saved Quotes tab or button on /review. */
export async function openSavedQuotesTab(page: Page): Promise<void> {
  const tab = page
    .getByRole("tab", { name: /saved quotes|bookmarks|saved/i })
    .or(page.getByRole("button", { name: /saved quotes|bookmarks/i }))
    .first();
  await expect(tab).toBeVisible();
  await tab.click();
}

/** Parses and validates all JSON-LD <script type="application/ld+json"> blocks on the page. */
export async function parseJsonLdBlocks(
  page: Page
): Promise<Array<Record<string, unknown>>> {
  const rawBlocks = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  return rawBlocks.map((raw) => {
    expect(raw).not.toContain("</script>");
    return JSON.parse(raw) as Record<string, unknown>;
  });
}
