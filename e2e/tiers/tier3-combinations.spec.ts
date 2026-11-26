import { expect, test } from "@playwright/test";

import { getCatalog } from "../../lib/catalog";
import { computePlacement, maxCatalogTier } from "../../lib/placement";

import {
  browserDayKey,
  clearClientState,
  completePlacementViaUI,
  completeReviewSessionViaUI,
  DESKTOP_VIEWPORT,
  discoverDraftSlugs,
  expectNoBannedText,
  expectNoHorizontalOverflow,
  extractSitemapPaths,
  getFirstGlossaryTermHeading,
  getFirstRegularLesson,
  getPrimarySourceLesson,
  getTiersBeyond10,
  glossarySearchInput,
  learnSearchInput,
  MOBILE_TALL_VIEWPORT,
  openSavedQuotesTab,
  playLessonFlow,
  readStoredProgress,
  routeRegex,
  seedProgress,
  seedRawProgress,
  setThemeViaUI,
  toggleBookmarkControl,
  waitForHydrated,
  watchErrors,
} from "./helpers";

const catalog = getCatalog();
const firstLesson = getFirstRegularLesson(catalog);
const primaryLesson = getPrimarySourceLesson(catalog);
const draftSlugs = discoverDraftSlugs(catalog);

test.beforeEach(async ({ page }) => {
  await clearClientState(page);
});

test.describe("Tier 3 — Cross-Feature Pairwise Combinations", () => {
  test("T3.01 placement pass unlocks higher tiers, persists across reload, and allows completing higher-tier lesson", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const expected = computePlacement(
      catalog.placement.map((q) => ({ tier: q.tier, correct: true })),
      maxCatalogTier(catalog.tiers)
    ).startTier;

    const actual = await completePlacementViaUI(page, "all-correct", catalog);
    expect(actual).toBe(expected);
    expect(expected).toBeGreaterThanOrEqual(2);

    await page.getByTestId("continue").click();
    await expect(page).toHaveURL(routeRegex("/learn"));
    await expect(page.getByTestId(`tier-${expected}`)).toHaveAttribute(
      "data-open",
      "true"
    );
    await expect(page.getByTestId("skipped-1")).toBeVisible();

    await page.reload();
    const stored = await readStoredProgress(page);
    expect(stored?.placement?.startTier).toBe(expected);

    const targetTier = catalog.tiers.find(
      (t) => t.tier === expected && t.lessons.length > 0
    );
    expect(targetTier).toBeDefined();
    const targetLesson =
      targetTier!.lessons.find((l) => !l.isCheckpoint) ??
      targetTier!.lessons[0];

    await playLessonFlow(page, targetLesson, { accuracy: "all-correct" });
    await page.goto("/learn");
    await page.reload();
    await expect(
      page.getByTestId(`lesson-${targetLesson.slug}`)
    ).toHaveAttribute("data-state", "complete");
    expect(
      Number(await page.getByTestId("points").innerText())
    ).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test("T3.02 lesson mistake feeds /review queue; 100% review clears missedSlugs and advances Daily Quests", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await playLessonFlow(page, firstLesson, { accuracy: "first-wrong" });

    const beforeReview = await readStoredProgress(page);
    expect(beforeReview?.missedSlugs ?? []).toContain(firstLesson.slug);

    await page.goto("/review");
    await waitForHydrated(page);
    const answered = await completeReviewSessionViaUI(page, catalog, {
      right: true,
    });
    expect(answered).toBeGreaterThan(0);

    await page.goto("/learn");
    await page.reload();
    const afterReview = await readStoredProgress(page);
    expect(afterReview?.missedSlugs ?? []).not.toContain(firstLesson.slug);
    await expect(page.getByTestId("daily-quests")).toContainText(/1\s*\/\s*1/);
    expect(errors).toEqual([]);
  });

  test("T3.03 lesson bookmark syncs to /review Saved Quotes tab and unbookmark removes it", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const primary = primaryLesson.sources.find((s) => s.role === "primary");
    expect(primary).toBeDefined();

    await page.goto(`/lesson/${primaryLesson.slug}`);
    await waitForHydrated(page);
    await toggleBookmarkControl(page);

    await page.reload();
    await waitForHydrated(page);
    const stored = await readStoredProgress(page);
    expect(stored?.bookmarks ?? []).toContain(primaryLesson.slug);

    await page.goto("/review");
    await waitForHydrated(page);
    await openSavedQuotesTab(page);
    await expect(page.locator("main")).toContainText(
      primary!.quote.slice(0, 28)
    );
    await expect(page.locator("main")).toContainText(primary!.locator);

    const quoteScope =
      (await page.getByRole("tabpanel").count()) > 0
        ? page.getByRole("tabpanel").first()
        : page.locator("main").first();
    const removeBtn = quoteScope
      .getByRole("button", { name: /remove|unbookmark|unsave|delete/i })
      .and(quoteScope.locator(':not([role="tab"])'))
      .filter({ visible: true })
      .first();
    if ((await removeBtn.count()) > 0) {
      await removeBtn.click();
    } else {
      await page.goto(`/lesson/${primaryLesson.slug}`);
      await waitForHydrated(page);
      await toggleBookmarkControl(page);
      await page.goto("/review");
      await openSavedQuotesTab(page);
    }

    await page.reload();
    await openSavedQuotesTab(page);
    const after = await readStoredProgress(page);
    expect(after?.bookmarks ?? []).not.toContain(primaryLesson.slug);
    expect(errors).toEqual([]);
  });

  test("T3.04 /glossary search & filter jump to linked verified lesson and completion updates /learn", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const categoryBtn = page
      .getByRole("button", {
        name: /theology|creed|ethics|worship|history|community/i,
      })
      .first();
    const categorySelect = page
      .getByRole("combobox", { name: /category/i })
      .first();
    if ((await categoryBtn.count()) > 0) {
      await categoryBtn.click();
    } else if ((await categorySelect.count()) > 0) {
      await categorySelect.selectOption({ index: 1 });
    } else {
      throw new Error("Expected glossary category filter control");
    }

    const firstHeading = await getFirstGlossaryTermHeading(page);
    const token = firstHeading.split(/\s+/)[0] ?? "";
    expect(token.length).toBeGreaterThan(0);
    await glossarySearchInput(page).fill(token);

    const lessonLink = page.locator('main a[href*="/lesson/"]').first();
    const href = await lessonLink.getAttribute("href");
    const slugMatch = href?.match(/\/lesson\/([^/?#]+)/);
    expect(slugMatch).toBeTruthy();
    const targetLesson = catalog.bySlug.get(slugMatch![1]);
    expect(targetLesson).toBeDefined();

    await lessonLink.click();
    await expect(page).toHaveURL(routeRegex(`/lesson/${targetLesson!.slug}`));

    await playLessonFlow(page, targetLesson!, { accuracy: "all-correct" });
    await page.goto("/learn");
    await expect(
      page.getByTestId(`lesson-${targetLesson!.slug}`)
    ).toHaveAttribute("data-state", "complete");
    expect(
      Number(await page.getByTestId("points").innerText())
    ).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test("T3.05 /settings dark theme and 50 XP goal update /learn Daily Quests across reload", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await setThemeViaUI(page, "dark", "settings");

    const goal50 = page
      .getByRole("radio", { name: /50/i })
      .or(page.getByRole("button", { name: /50\s*xp/i }))
      .first();
    await expect(goal50).toBeVisible();
    await goal50.click();

    await page.goto("/learn");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.getByTestId("daily-quests")).toContainText(/\/\s*50/);

    await playLessonFlow(page, firstLesson, { accuracy: "all-correct" });
    await page.goto("/learn");
    await expect(page.getByTestId("daily-quests")).toContainText(/\/\s*50/);
    expect(errors).toEqual([]);
  });

  test("T3.06 /learn tier-jump and search reach Tier >10 lesson and 100% completion records mastery & XP", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    const beyond10 = getTiersBeyond10(catalog);
    expect(beyond10.length).toBeGreaterThan(0);
    const targetTier = beyond10[0];
    const targetLesson =
      targetTier.lessons.find((l) => !l.isCheckpoint) ?? targetTier.lessons[0];

    await seedProgress(page, {
      placement: {
        startTier: targetTier.tier,
        answeredAt: new Date().toISOString(),
        skipped: false,
      },
    });

    await page.goto("/learn");
    await waitForHydrated(page);

    const tierBtn = page
      .getByRole("button", {
        name: new RegExp(`tier\\s*${targetTier.tier}\\b`, "i"),
      })
      .or(
        page.getByRole("link", {
          name: new RegExp(`tier\\s*${targetTier.tier}\\b`, "i"),
        })
      );
    const tierSelect = page.getByRole("combobox", { name: /tier|jump/i });
    if ((await tierBtn.count()) > 0) {
      await tierBtn.first().click();
    } else if ((await tierSelect.count()) > 0) {
      await tierSelect.first().selectOption({ value: String(targetTier.tier) });
    } else {
      throw new Error("Expected tier-jump control on /learn");
    }
    await expect(page.getByTestId(`tier-${targetTier.tier}`)).toBeInViewport();

    const query =
      targetLesson.title.split(/\s+/).find((w) => w.length >= 5) ??
      targetLesson.slug;
    await learnSearchInput(page).fill(query);
    await expect(page.getByTestId(`lesson-${targetLesson.slug}`)).toBeVisible();

    await playLessonFlow(page, targetLesson, { accuracy: "all-correct" });
    await page.goto("/learn");
    const completedNode = page.getByTestId(`lesson-${targetLesson.slug}`);
    await expect(completedNode).toHaveAttribute("data-state", "complete");
    const explicitMastery = await completedNode
      .locator(
        '[aria-label*="master" i], [aria-label*="100%" i], [data-mastery="true"], [data-testid*="mastery" i], [data-testid*="crown" i], [title*="master" i]'
      )
      .count();
    const svgCount = await completedNode.locator("svg").count();
    expect(explicitMastery > 0 || svgCount > 1).toBe(true);
    const stored = await readStoredProgress(page);
    expect(stored?.lessonStats?.[targetLesson.slug]?.bestAccuracy).toBe(100);
    expect(errors).toEqual([]);
  });

  test("T3.07 View source peek drawer and Hint toggle preserve 100% accuracy and zero penalty", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const res = await playLessonFlow(page, primaryLesson, {
      accuracy: "all-correct",
      peekSourceOnFirstQuestion: true,
      openHintOnFirstQuestion: true,
    });

    expect(res.peekOpened).toBe(true);
    expect(res.hintOpened).toBe(true);
    await expect(page.getByTestId("score")).toContainText(
      `${res.totalQuestions} of ${res.totalQuestions}`
    );
    await expect(page.getByTestId("result-points")).toContainText(
      String(res.totalQuestions * 10)
    );
    const stored = await readStoredProgress(page);
    expect(stored?.missedSlugs ?? []).not.toContain(primaryLesson.slug);
    expect(errors).toEqual([]);
  });

  test("T3.08 /settings reset clears completed lessons, bookmarks, today, missedSlugs, and placement", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const today = await browserDayKey(page, 0);
    await seedProgress(page, {
      completed: [firstLesson.slug],
      points: 80,
      streak: { count: 3, lastDay: today },
      placement: {
        startTier: 2,
        answeredAt: new Date().toISOString(),
        skipped: false,
      },
      dailyGoalXp: 50,
      today: { date: today, xp: 20, lessons: 1 },
      lessonStats: {
        [firstLesson.slug]: {
          bestAccuracy: 50,
          attempts: 1,
          lastPracticedAt: new Date().toISOString(),
        },
      },
      missedSlugs: [firstLesson.slug],
      bookmarks: [primaryLesson.slug],
    });

    let dialogs = 0;
    page.on("dialog", (d) => {
      dialogs++;
      void d.dismiss();
    });

    await page.goto("/settings");
    await waitForHydrated(page);
    await page.getByTestId("reset-open").click();
    await page.getByTestId("reset-confirm").click();
    await expect(page.getByTestId("reset-done")).toBeVisible();

    await page.goto("/learn");
    await expect(page.getByTestId("points")).toHaveText("0");
    await expect(page.getByTestId("streak")).toHaveText("0");
    await expect(page.getByTestId("skipped-1")).toHaveCount(0);

    await page.goto("/review");
    await openSavedQuotesTab(page);
    const stored = await readStoredProgress(page);
    expect(stored?.bookmarks ?? []).toEqual([]);
    expect(stored?.missedSlugs ?? []).toEqual([]);
    expect(dialogs).toBe(0);
    expect(errors).toEqual([]);
  });

  test("T3.09 full internal crawl verifies HTTP 200, canonical, OG, safe external links, and zero banned terms", async ({
    page,
    request,
  }) => {
    const errors = watchErrors(page);
    const routes = [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/placement",
      "/sources",
      "/about",
      ...catalog.lessons.slice(0, 6).map((l) => `/lesson/${l.slug}`),
    ];

    for (const route of routes) {
      const res = await request.get(route);
      expect(res.status(), route).toBe(200);
      const html = await res.text();
      expectNoBannedText(html, route, true);

      await page.goto(route);
      expect((await page.title()).trim().length).toBeGreaterThan(0);
      expect(
        await page.locator('link[rel="canonical"]').getAttribute("href")
      ).toBeTruthy();
      expect(
        await page.locator('meta[property="og:title"]').getAttribute("content")
      ).toBeTruthy();
      expect(
        await page
          .locator('meta[property="og:description"]')
          .getAttribute("content")
      ).toBeTruthy();

      const ext = await page.locator('a[href^="http"]').evaluateAll((as) =>
        as.map((a) => ({
          href: a.getAttribute("href") ?? "",
          target: a.getAttribute("target") ?? "",
          rel: a.getAttribute("rel") ?? "",
        }))
      );
      for (const item of ext) {
        expect(item.href).toMatch(/^https:\/\//);
        if (item.target === "_blank") expect(item.rel).toMatch(/noopener/);
      }
    }
    expect(errors).toEqual([]);
  });

  test("T3.10 sitemap.xml, robots.txt, and manifest.webmanifest enforce consistency and DRAFT exclusion", async ({
    request,
  }) => {
    const smRes = await request.get("/sitemap.xml");
    expect(smRes.status()).toBe(200);
    const smXml = await smRes.text();
    const paths = extractSitemapPaths(smXml);

    expect(paths).not.toContain("/settings");
    for (const draft of draftSlugs) {
      expect(paths).not.toContain(`/lesson/${draft}`);
      const draftRes = await request.get(`/lesson/${draft}`);
      expect(draftRes.status()).toBe(404);
    }

    for (const p of paths.slice(0, 20)) {
      const r = await request.get(p);
      expect(r.status(), p).toBe(200);
    }

    const robotsText = await (await request.get("/robots.txt")).text();
    expect(robotsText).toMatch(/Disallow:\s*\/settings/i);
    expect(robotsText).toMatch(/Sitemap:/i);

    const settingsHtml = await (await request.get("/settings")).text();
    expect(settingsHtml.toLowerCase()).toContain("noindex");

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name?: string;
      start_url?: string;
    };
    expect(manifest.name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
  });

  test("T3.11 PracticeModal + legacy v1 localStorage payload hydrate and replay cleanly", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const today = await browserDayKey(page, 0);
    await seedRawProgress(
      page,
      JSON.stringify({
        completed: [primaryLesson.slug],
        points: 20,
        streak: { count: 1, lastDay: today },
        placement: null,
      })
    );

    await page.goto("/learn");
    await expect(
      page.getByTestId(`lesson-${primaryLesson.slug}`)
    ).toHaveAttribute("data-state", "complete");
    await expect(page.getByTestId("points")).toHaveText("20");

    await page.goto("/review");
    await waitForHydrated(page);

    await playLessonFlow(page, primaryLesson, {
      accuracy: "all-correct",
      bookmarkOnSource: true,
      dismissPracticeModal: true,
    });
    const stored = await readStoredProgress(page);
    expect(stored?.bookmarks ?? []).toContain(primaryLesson.slug);
    expect(errors).toEqual([]);
  });

  test("T3.12 mobile 360x800 bottom nav, /learn, and /glossary work in dark mode with zero overflow", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_TALL_VIEWPORT);
    const errors = watchErrors(page);

    await page.goto("/learn");
    await setThemeViaUI(page, "dark", "toggle");
    await expectNoHorizontalOverflow(page, "/learn mobile dark");

    const bottomNav = page.getByRole("navigation", {
      name: /mobile navigation/i,
    });
    const reviewLink = bottomNav.getByRole("link", { name: /review/i });
    if ((await reviewLink.count()) > 0) {
      await reviewLink.click();
    } else {
      await page.getByRole("button", { name: /open menu/i }).click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: /review/i })
        .click();
    }
    await expect(page).toHaveURL(routeRegex("/review"));
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expectNoHorizontalOverflow(page, "/review mobile dark");

    const glossaryLink = bottomNav.getByRole("link", { name: /glossary/i });
    if ((await glossaryLink.count()) > 0) {
      await glossaryLink.click();
    } else {
      await page.getByRole("button", { name: /open menu/i }).click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: /glossary/i })
        .click();
    }
    await expect(page).toHaveURL(routeRegex("/glossary"));
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expectNoHorizontalOverflow(page, "/glossary mobile dark");

    await page.locator('main a[href*="/lesson/"]').first().click();
    await expect(page).toHaveURL(/\/lesson\/\d+\.\d+\.\d+\/?$/);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expectNoHorizontalOverflow(page, "/lesson mobile dark");
    expect(errors).toEqual([]);
  });
});
