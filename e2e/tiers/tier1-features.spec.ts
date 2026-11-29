import { expect, test } from "@playwright/test";

import { getCatalog } from "../../lib/catalog";
import { computePlacement, maxCatalogTier } from "../../lib/placement";

import {
  browserDayKey,
  clearClientState,
  completePlacementViaUI,
  completeReviewSessionViaUI,
  DESKTOP_VIEWPORT,
  expectNoBannedText,
  extractSitemapPaths,
  getFirstGlossaryTermHeading,
  getFirstRegularLesson,
  getOrderLesson,
  getPrimarySourceLesson,
  getRegularLessonsInTier,
  getTiersBeyond10,
  glossarySearchInput,
  learnSearchInput,
  MOBILE_VIEWPORT,
  normalizePath,
  openSavedQuotesTab,
  parseJsonLdBlocks,
  playLessonFlow,
  readStoredProgress,
  routeRegex,
  seedProgress,
  setThemeViaUI,
  toAppRelativeUrl,
  toggleBookmarkControl,
  waitForHydrated,
  watchErrors,
} from "./helpers";

const catalog = getCatalog();
const firstLesson = getFirstRegularLesson(catalog);
const primaryLesson = getPrimarySourceLesson(catalog);

test.beforeEach(async ({ page }) => {
  await clearClientState(page);
});

test.describe("Tier 1 — F1: Landing & Global Navigation", () => {
  test("F1.1 landing hero displays universal framing and working dual CTAs", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toContainText(/Learn Islam through the Qur'an/i);

    const placementCta = page.getByTestId("cta-placement");
    const startCta = page.getByTestId("cta-start");
    await expect(placementCta).toBeVisible();
    await expect(startCta).toBeVisible();

    await placementCta.click();
    await expect(page).toHaveURL(routeRegex("/placement"));

    await page.goto("/");
    await startCta.click();
    await expect(page).toHaveURL(routeRegex("/learn"));
    expect(errors).toEqual([]);
  });

  test("F1.2 desktop sidebar navigation exposes all main routes at 1280px", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");
    await waitForHydrated(page);

    const nav = page.getByRole("navigation", { name: /main/i });
    await expect(nav).toBeVisible();

    const expectedRoutes = [
      { label: /learn/i, path: "/learn" },
      { label: /review/i, path: "/review" },
      { label: /glossary/i, path: "/glossary" },
      { label: /sources/i, path: "/sources" },
      { label: /about/i, path: "/about" },
      { label: /settings/i, path: "/settings" },
      { label: /level|placement/i, path: "/placement" },
    ];

    for (const item of expectedRoutes) {
      const link = nav.getByRole("link", { name: item.label }).first();
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(routeRegex(item.path));
      await expect(page.locator("main").first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test("F1.3 mobile header, slide-over menu dialog, and bottom nav work at 360px", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");

    const desktopSidebar = page.getByRole("navigation", { name: /main/i });
    await expect(desktopSidebar).toBeHidden();

    await expect(
      page.getByRole("navigation", { name: /menu bar/i })
    ).toBeVisible();
    const bottomNav = page.getByRole("navigation", {
      name: /mobile navigation/i,
    });
    await expect(bottomNav).toBeVisible();
    await expect(
      bottomNav.getByRole("link", { name: /learn/i })
    ).toHaveAttribute("aria-current", "page");

    await page.getByRole("button", { name: /open menu/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: /about/i })).toBeVisible();
    await dialog.getByRole("link", { name: /sources/i }).click();
    await expect(page).toHaveURL(routeRegex("/sources"));
    expect(errors).toEqual([]);
  });

  test("F1.4 theme toggle switches dark mode and persists across route changes and reload", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/");

    await setThemeViaUI(page, "dark", "toggle");
    await page.goto("/learn");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    await setThemeViaUI(page, "light", "toggle");
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    expect(errors).toEqual([]);
  });

  test("F1.5 skip-to-content link moves focus into main landmark", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: /skip to content/i });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toHaveAttribute("href", "#main");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);

    const focusedMainDirectly = await page.evaluate(
      () => document.activeElement?.id === "main"
    );
    if (!focusedMainDirectly) {
      await page.keyboard.press("Tab");
    }
    const activeInsideMain = await page.evaluate(() =>
      Boolean(document.activeElement?.closest("#main"))
    );
    expect(activeInsideMain).toBe(true);
    expect(errors).toEqual([]);
  });

  test("F1.6 global landing footer displays free non-commercial notice and safe attribution", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/");

    const footer = page
      .locator('footer, [role="contentinfo"]')
      .or(page.locator("main + div"))
      .first();
    await expect(footer).toBeVisible();
    await expect(footer).toContainText(
      /free|ad-free|non-commercial|login-free/i
    );
    await expect(footer).toContainText(/non-commercial|mit/i);

    const extLinks = footer.locator('a[href^="http"]');
    const count = await extLinks.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const link = extLinks.nth(i);
      await expect(link).toHaveAttribute("href", /^https:\/\//);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F2: Roadmap (/learn), Search/Filter/Tier-Jump & Tiers >10", () => {
  test("F2.1 roadmap dynamically renders verified tiers beyond Tier 10", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const beyond10 = getTiersBeyond10(catalog);
    expect(beyond10.length).toBeGreaterThan(0);

    await page.goto("/learn");
    for (const tier of beyond10) {
      const section = page.getByTestId(`tier-${tier.tier}`);
      await expect(section).toBeVisible();
      await expect(section).toContainText(tier.name);
    }
    expect(errors).toEqual([]);
  });

  test("F2.2 tier-jump navigation scrolls or focuses selected target tier", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    const targetTier =
      getTiersBeyond10(catalog)[0]?.tier ??
      catalog.tiers[catalog.tiers.length - 1].tier;

    await page.goto("/learn");
    await waitForHydrated(page);

    const tierBtn = page
      .getByRole("button", {
        name: new RegExp(`tier\\s*${targetTier}\\b`, "i"),
      })
      .or(
        page.getByRole("link", {
          name: new RegExp(`tier\\s*${targetTier}\\b`, "i"),
        })
      );
    const tierSelect = page.getByRole("combobox", { name: /tier|jump/i });

    if ((await tierBtn.count()) > 0) {
      await tierBtn.first().click();
    } else if ((await tierSelect.count()) > 0) {
      await tierSelect.first().selectOption({ value: String(targetTier) });
    } else {
      throw new Error("Expected tier-jump control on /learn");
    }

    const section = page.getByTestId(`tier-${targetTier}`);
    await expect(section).toBeVisible();
    await expect(section).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test("F2.3 keyword search and filter narrow roadmap lessons and restore on clear", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/learn");
    await waitForHydrated(page);

    const visibleLessons = page
      .locator('a[data-testid^="lesson-"][data-state]')
      .filter({ visible: true });
    const initialCount = await visibleLessons.count();
    expect(initialCount).toBeGreaterThan(1);

    const search = learnSearchInput(page);
    await expect(search).toBeVisible();
    const query =
      firstLesson.title.split(/\s+/).find((w) => w.length >= 5) ??
      firstLesson.slug;
    await search.fill(query);

    await expect(page.getByTestId(`lesson-${firstLesson.slug}`)).toBeVisible();
    const filteredCount = await visibleLessons.count();
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThan(initialCount);

    await search.fill("");
    await expect(visibleLessons).toHaveCount(initialCount);
    expect(errors).toEqual([]);
  });

  test("F2.4 unit guidebook dialog lists unit lessons and launches available lesson", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");

    const guideBtn = page
      .getByRole("button", { name: /guidebook for tier 1 · unit 1/i })
      .first();
    await expect(guideBtn).toBeVisible();
    await guideBtn.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(firstLesson.title);

    await dialog
      .locator(`a[href*="/lesson/${firstLesson.slug}"]`)
      .first()
      .click();
    await expect(page).toHaveURL(routeRegex(`/lesson/${firstLesson.slug}`));
    expect(errors).toEqual([]);
  });

  test("F2.5 mobile UnitBanner renders direct Continue CTA at 360px", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");

    const firstBanner = page.getByTestId("unit-banner").first();
    await expect(firstBanner).toBeVisible();
    const continueCta = firstBanner
      .locator("a, button")
      .filter({ hasText: /continue|start/i })
      .filter({ visible: true })
      .first();
    await expect(continueCta).toBeVisible();
    await continueCta.click();
    await expect(page).toHaveURL(/\/lesson\/\d+\.\d+\.\d+\/?$/);
    expect(errors).toEqual([]);
  });

  test("F2.6 completing first lesson marks it complete with mastery indicator and unlocks next lesson", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const tier1Regular = getRegularLessonsInTier(catalog, 1);
    expect(tier1Regular.length).toBeGreaterThanOrEqual(2);
    const secondLesson = tier1Regular[1];

    await playLessonFlow(page, firstLesson, { accuracy: "all-correct" });
    await page.goto("/learn");
    await page.reload();

    const firstNode = page.getByTestId(`lesson-${firstLesson.slug}`);
    await expect(firstNode).toHaveAttribute("data-state", "complete");
    const label = (await firstNode.getAttribute("aria-label")) ?? "";
    expect(label.toLowerCase()).toContain("completed");
    const explicitMastery = await firstNode
      .locator(
        '[aria-label*="master" i], [aria-label*="100%" i], [data-mastery="true"], [data-testid*="mastery" i], [data-testid*="crown" i], [title*="master" i]'
      )
      .count();
    const svgCount = await firstNode.locator("svg").count();
    expect(explicitMastery > 0 || svgCount > 1).toBe(true);

    const secondNode = page.getByTestId(`lesson-${secondLesson.slug}`);
    await expect(secondNode).toHaveAttribute("data-state", "available");
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F3: Interactive Lesson Player", () => {
  test("F3.1 SOURCE card shows verbatim quote, citation, preview badge, and safe external link", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const source = primaryLesson.sources.find((s) => s.role === "primary");
    expect(source).toBeDefined();

    await page.goto(`/lesson/${primaryLesson.slug}`);
    await waitForHydrated(page);

    const figure = page.getByTestId("source-card").first();
    await expect(figure).toBeVisible();
    await expect(figure).toContainText(source!.quote);
    await expect(page.getByTestId("citation").first()).toContainText(
      source!.locator
    );
    await expect(page.getByTestId("preview-badge").first()).toContainText(
      /Preview/i
    );

    const fullLink = figure.getByRole("link", { name: /read the full text/i });
    await expect(fullLink).toHaveAttribute("href", /^https:\/\//);
    await expect(fullLink).toHaveAttribute("target", "_blank");
    await expect(fullLink).toHaveAttribute("rel", /noopener/);
    expect(errors).toEqual([]);
  });

  test("F3.2 SELECT happy path shows combo badge, completion score, and updates XP and streak", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const result = await playLessonFlow(page, firstLesson, {
      accuracy: "all-correct",
      expectComboBadge: true,
    });

    await expect(page.getByTestId("score")).toContainText(
      `${result.totalQuestions} of ${result.totalQuestions}`
    );
    await expect(page.getByTestId("result-points")).toContainText(
      String(result.totalQuestions * 10)
    );

    await page.goto("/learn");
    await expect(page.getByTestId("points")).toHaveText(
      String(result.totalQuestions * 10)
    );
    await expect(page.getByTestId("streak")).toHaveText("1");
    expect(errors).toEqual([]);
  });

  test("F3.3 SELECT wrong answer reveals correct choice, explanation, and awards 0 XP", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await page.getByTestId("continue").click();

    const firstSelect = firstLesson.questions.find((q) => q.type === "select");
    expect(firstSelect).toBeDefined();
    if (firstSelect && firstSelect.type === "select") {
      const wrongIdx = (firstSelect.correct + 1) % 3;
      await page.getByTestId(`option-${wrongIdx}`).click();
      await page.getByTestId("check").click();

      await expect(page.getByTestId("footer")).toHaveAttribute(
        "data-status",
        "wrong"
      );
      await expect(page.getByTestId("footer-message")).toContainText(
        /correct answer is shown above/i
      );
      await expect(page.getByTestId("explanation")).toContainText(
        firstSelect.explanation
      );
      await expect(
        page.getByTestId(`option-${firstSelect.correct}`)
      ).toHaveAttribute("data-status", "correct");
    }

    await playLessonFlow(page, firstLesson, { accuracy: "all-wrong" });
    await expect(page.getByTestId("score")).toContainText(
      `0 of ${firstLesson.questions.length}`
    );
    await page.goto("/learn");
    await expect(page.getByTestId("points")).toHaveText("0");
    expect(errors).toEqual([]);
  });

  test("F3.4 ORDER challenge supports placement and completes cleanly", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const orderLesson = getOrderLesson(catalog);
    const res = await playLessonFlow(page, orderLesson, {
      accuracy: "all-correct",
    });

    await expect(page.getByTestId("score")).toContainText(
      `${res.totalQuestions} of ${res.totalQuestions}`
    );
    expect(errors).toEqual([]);
  });

  test("F3.5 in-lesson View source peek and non-penalizing Hint preserve 100% score", async ({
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
    const stored = await readStoredProgress(page);
    expect(stored?.missedSlugs ?? []).not.toContain(primaryLesson.slug);
    expect(errors).toEqual([]);
  });

  test("F3.6 quote bookmark persists to localStorage and completion Next lesson advances", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const tier1Regular = getRegularLessonsInTier(catalog, 1);
    const secondLesson = tier1Regular[1];

    await playLessonFlow(page, firstLesson, {
      accuracy: "all-correct",
      bookmarkOnSource: true,
    });

    const stored = await readStoredProgress(page);
    expect(stored?.bookmarks ?? []).toContain(firstLesson.slug);

    if (secondLesson) {
      await page.getByTestId("continue").click();
      await expect(page).toHaveURL(routeRegex(`/lesson/${secondLesson.slug}`));
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F4: Smart Review, Saved Quotes, Daily Quests & Goal", () => {
  test("F4.1 Daily Quests reflect today XP and lesson progress after completion", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/learn");
    const quests = page.getByTestId("daily-quests");
    await expect(quests).toContainText(/0\s*\/\s*20/);
    await expect(quests).toContainText(/0\s*\/\s*1/);

    await playLessonFlow(page, firstLesson, { accuracy: "all-correct" });
    await page.goto("/learn");
    await expect(quests).toContainText(/1\s*\/\s*1/);
    await expect(quests).toContainText(/all done!/i);
    expect(errors).toEqual([]);
  });

  test("F4.2 changing daily goal in /settings updates Daily Quests target on /learn", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/settings");
    await waitForHydrated(page);

    const goal50 = page
      .getByRole("radio", { name: /50/i })
      .or(page.getByRole("button", { name: /50\s*xp/i }))
      .first();
    await expect(goal50).toBeVisible();
    await goal50.click();

    await page.goto("/learn");
    await page.reload();
    await expect(page.getByTestId("daily-quests")).toContainText(/\/\s*50/);
    expect(errors).toEqual([]);
  });

  test("F4.3 missed lesson is queued into /review Smart Review", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await playLessonFlow(page, firstLesson, { accuracy: "first-wrong" });

    const stored = await readStoredProgress(page);
    expect(stored?.missedSlugs ?? []).toContain(firstLesson.slug);

    const res = await page.goto("/review");
    expect(res?.status()).toBe(200);
    await waitForHydrated(page);
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const quoteSnippet = firstLesson.sources[0]?.quote?.slice(0, 24);
    const patternParts = [esc(firstLesson.slug), esc(firstLesson.title)];
    if (quoteSnippet) patternParts.push(esc(quoteSnippet));
    await expect(page.locator("main")).toContainText(
      new RegExp(patternParts.join("|"), "i")
    );
    expect(errors).toEqual([]);
  });

  test("F4.4 completing Smart Review awards XP and clears missed lesson", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const today = await browserDayKey(page, 0);
    await seedProgress(page, {
      completed: [firstLesson.slug],
      points: 10,
      streak: { count: 1, lastDay: today },
      today: { date: today, xp: 10, lessons: 1 },
      lessonStats: {
        [firstLesson.slug]: {
          bestAccuracy: 50,
          attempts: 1,
          lastPracticedAt: new Date().toISOString(),
        },
      },
      missedSlugs: [firstLesson.slug],
      bookmarks: [],
    });

    await page.goto("/review");
    await waitForHydrated(page);
    const answered = await completeReviewSessionViaUI(page, catalog, {
      right: true,
    });
    expect(answered).toBeGreaterThan(0);

    const stored = await readStoredProgress(page);
    expect(stored?.missedSlugs ?? []).not.toContain(firstLesson.slug);
    expect(stored?.points ?? 0).toBeGreaterThan(10);
    expect(errors).toEqual([]);
  });

  test("F4.5 Saved Quotes tab displays bookmarked lesson quote and link", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const primary = primaryLesson.sources.find((s) => s.role === "primary");
    expect(primary).toBeDefined();

    await seedProgress(page, {
      bookmarks: [primaryLesson.slug],
    });

    await page.goto("/review");
    await waitForHydrated(page);
    await openSavedQuotesTab(page);

    await expect(page.locator("main")).toContainText(
      primary!.quote.slice(0, 28)
    );
    await expect(
      page.locator(`main a[href*="/lesson/${primaryLesson.slug}"]`).first()
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("F4.6 removing a bookmark updates Saved Quotes and persists across reload", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await seedProgress(page, {
      bookmarks: [primaryLesson.slug],
    });

    await page.goto("/review");
    await waitForHydrated(page);
    await openSavedQuotesTab(page);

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
    const stored = await readStoredProgress(page);
    expect(stored?.bookmarks ?? []).not.toContain(primaryLesson.slug);
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F5: Scholarly Glossary (/glossary)", () => {
  test("F5.1 glossary page renders scholarly terms with definitions", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const res = await page.goto("/glossary");
    expect(res?.status()).toBe(200);
    await waitForHydrated(page);

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /glossary/i
    );
    const lessonLinks = page.locator('main a[href*="/lesson/"]');
    expect(await lessonLinks.count()).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test("F5.2 glossary live search filters displayed terms and restores on clear", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const cards = page.locator("main article, main li, main [data-term-id]");
    const initialCount = await cards.count();
    expect(initialCount).toBeGreaterThan(1);

    const firstHeading = await getFirstGlossaryTermHeading(page);
    const query = firstHeading.trim().split(/\s+/)[0] || "Fitrah";

    const search = glossarySearchInput(page);
    await search.fill(query);
    await expect.poll(() => cards.count()).toBeGreaterThan(0);
    await expect.poll(() => cards.count()).toBeLessThan(initialCount);

    await search.fill("");
    await expect(cards).toHaveCount(initialCount);
    expect(errors).toEqual([]);
  });

  test("F5.3 glossary category filter narrows displayed terms", async ({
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

    const links = page.locator('main a[href*="/lesson/"]');
    const before = await links.count();
    expect(before).toBeGreaterThan(1);

    if ((await categoryBtn.count()) > 0) {
      await categoryBtn.click();
    } else if ((await categorySelect.count()) > 0) {
      await categorySelect.selectOption({ index: 1 });
    } else {
      throw new Error("Expected glossary category filter control");
    }

    await expect.poll(() => links.count()).toBeGreaterThan(0);
    await expect.poll(() => links.count()).toBeLessThan(before);
    expect(errors).toEqual([]);
  });

  test("F5.4 glossary filter and reset restore full term list, count, and lesson links", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const cards = page.locator("main article, main li, main [data-term-id]");
    const links = page.locator('main a[href*="/lesson/"]');
    const initialCount = await cards.count();
    const initialLinksCount = await links.count();
    expect(initialCount).toBeGreaterThan(1);
    expect(initialLinksCount).toBeGreaterThan(1);

    const glossaryCount = page.getByTestId("glossary-count");
    if ((await glossaryCount.count()) > 0) {
      await expect(glossaryCount).toContainText(
        new RegExp(`Showing\\s+${initialCount}\\s+of\\s+${initialCount}`, "i")
      );
    }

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

    await expect.poll(() => cards.count()).toBeGreaterThan(0);
    await expect.poll(() => cards.count()).toBeLessThan(initialCount);
    const afterCatCount = await cards.count();
    if ((await glossaryCount.count()) > 0) {
      await expect(glossaryCount).toContainText(
        new RegExp(`Showing\\s+${afterCatCount}\\s+of\\s+${initialCount}`, "i")
      );
    }

    const firstHeading = await getFirstGlossaryTermHeading(page);
    const token = firstHeading.trim().split(/\s+/)[0] || "Tawhid";
    const search = glossarySearchInput(page);
    await search.fill(token);

    await expect.poll(() => cards.count()).toBeGreaterThan(0);
    if (afterCatCount > 1) {
      await expect.poll(() => cards.count()).toBeLessThan(afterCatCount);
    }

    const tierSelect = page.getByRole("combobox", { name: /tier/i }).first();
    const tierBtn = page.getByRole("button", { name: /tier\s*1\b/i }).first();
    if ((await tierSelect.count()) > 0) {
      await tierSelect.selectOption({ value: "1" }).catch(async () => {
        await tierSelect.selectOption({ index: 1 });
      });
    } else if ((await tierBtn.count()) > 0) {
      await tierBtn.click();
    }

    const clearSearchBtn = page
      .getByRole("button", { name: /clear search|clear filters|clear/i })
      .first();
    if ((await clearSearchBtn.count()) > 0) {
      await clearSearchBtn.click();
    } else {
      await search.fill("");
    }

    const allCategoryBtn = page.getByRole("button", { name: /^all$/i }).first();
    if ((await allCategoryBtn.count()) > 0) {
      await allCategoryBtn.click();
    } else if ((await categorySelect.count()) > 0) {
      await categorySelect.selectOption({ index: 0 });
    }

    if ((await tierSelect.count()) > 0) {
      await tierSelect.selectOption({ index: 0 });
    } else {
      const allTierBtn = page
        .getByRole("button", { name: /all tiers/i })
        .first();
      if ((await allTierBtn.count()) > 0) {
        await allTierBtn.click();
      }
    }

    await expect(cards).toHaveCount(initialCount);
    await expect(links).toHaveCount(initialLinksCount);
    if ((await glossaryCount.count()) > 0) {
      await expect(glossaryCount).toContainText(
        new RegExp(`Showing\\s+${initialCount}\\s+of\\s+${initialCount}`, "i")
      );
    }

    const hrefs = await links.evaluateAll((as) =>
      as.map((a) => a.getAttribute("href") ?? "")
    );
    expect(hrefs.some((h) => /\/lesson\/1\./.test(h))).toBe(true);
    expect(hrefs.some((h) => /\/lesson\/(?:[2-9]|\d{2})\./.test(h))).toBe(true);
    expect(errors).toEqual([]);
  });

  test("F5.5 glossary linked lesson badge navigates to verified lesson", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const firstLink = page.locator('main a[href*="/lesson/"]').first();
    const href = await firstLink.getAttribute("href");
    expect(href).toBeTruthy();

    await firstLink.click();
    await expect(page).toHaveURL(/\/lesson\/\d+\.\d+\.\d+\/?$/);
    await expect(page.getByTestId("lesson-player")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("F5.6 glossary rendered text contains zero banned terms", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);
    const bodyText = await page.locator("main").innerText();
    expectNoBannedText(bodyText, "/glossary");
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F6: Placement Assessment (/placement)", () => {
  test("F6.1 placement intro reflects dynamic question count and skip link", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/placement");
    await waitForHydrated(page);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Find my level/i
    );
    await expect(page.locator("main")).toContainText(
      String(catalog.placement.length)
    );
    await expect(page.getByTestId("placement-skip")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("F6.2 skipping placement stores startTier 1 with skipped true and opens Tier 1", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/placement");
    await waitForHydrated(page);
    await page.getByTestId("placement-skip").click();

    await expect(page).toHaveURL(routeRegex("/learn"));
    await expect(page.getByTestId("tier-1")).toHaveAttribute(
      "data-open",
      "true"
    );
    const stored = await readStoredProgress(page);
    expect(stored?.placement?.startTier).toBe(1);
    expect(stored?.placement?.skipped).toBe(true);
    expect(errors).toEqual([]);
  });

  test("F6.3 answering all placement questions correctly unlocks computed startTier", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const expected = computePlacement(
      catalog.placement.map((q) => ({ tier: q.tier, correct: true })),
      maxCatalogTier(catalog.tiers)
    ).startTier;

    const startTier = await completePlacementViaUI(
      page,
      "all-correct",
      catalog
    );
    expect(startTier).toBe(expected);

    await page.getByTestId("continue").click();
    await expect(page).toHaveURL(routeRegex("/learn"));
    await expect(page.getByTestId(`tier-${expected}`)).toHaveAttribute(
      "data-open",
      "true"
    );
    if (expected > 1) {
      await expect(page.getByTestId("skipped-1")).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test("F6.4 answering all placement questions wrong starts at Tier 1", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const startTier = await completePlacementViaUI(page, "all-wrong", catalog);
    expect(startTier).toBe(1);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Start at Tier 1/i
    );
    await expect(page.locator("main")).toContainText(
      /Nothing is lost by starting here/i
    );
    expect(errors).toEqual([]);
  });

  test("F6.5 partial placement stops at first failed tier", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const qs = catalog.placement;
    const firstTier = qs[0]?.tier ?? 1;
    let failedOnce = false;
    const simulated = qs.map((q) => {
      if (q.tier === firstTier && !failedOnce) {
        return { tier: q.tier, correct: true };
      }
      if (!failedOnce) {
        failedOnce = true;
      }
      return { tier: q.tier, correct: false };
    });
    const expected = computePlacement(
      simulated,
      maxCatalogTier(catalog.tiers)
    ).startTier;

    const actual = await completePlacementViaUI(page, "partial", catalog);
    expect(actual).toBe(expected);
    expect(errors).toEqual([]);
  });

  test("F6.6 Retake the quiz resets placement session to Question 1", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await completePlacementViaUI(page, "all-wrong", catalog);

    await page.getByTestId("practise-again").click();
    await expect(page.locator("main")).toContainText(
      `Question 1 of ${catalog.placement.length}`
    );
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F7: Sources, About, Settings & Theme Modes", () => {
  test("F7.1 Sources page lists all primary sources, verification rules, and licenses", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/sources");

    const entries = page.getByTestId("source-entry");
    expect(await entries.count()).toBeGreaterThanOrEqual(6);
    await expect(page.locator("main")).toContainText(/How quotes are checked/i);
    await expect(page.locator("main")).toContainText(/CC BY 3\.0/i);
    await expect(page.locator("main")).toContainText(/MIT/i);
    expect(errors).toEqual([]);
  });

  test("F7.2 About page conveys universal scholarly scope and qualified-teacher notice", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/about");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /About The Roadmap/i
    );
    await expect(page.locator("main")).toContainText(
      /learn from a qualified teacher/i
    );
    await expect(
      page.locator('main a[href*="/sources"]').first()
    ).toBeVisible();
    await expect(
      page.locator('main a[href*="/settings"]').first()
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("F7.3 Settings theme radiogroup switches Light, Dark, and System modes", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await setThemeViaUI(page, "dark", "settings");
    await expect(page.getByTestId("theme-dark")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    await setThemeViaUI(page, "light", "settings");
    await expect(page.getByTestId("theme-light")).toHaveAttribute(
      "aria-checked",
      "true"
    );

    await page.getByTestId("theme-system").click();
    await expect(page.getByTestId("theme-system")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(errors).toEqual([]);
  });

  test("F7.4 Settings statistics accurately reflect completed lessons, XP, streak, and placement", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const res = await playLessonFlow(page, firstLesson, {
      accuracy: "all-correct",
    });

    await page.goto("/settings");
    await waitForHydrated(page);
    await expect(page.getByTestId("stat-completed")).toHaveText("1");
    await expect(page.getByTestId("stat-points")).toHaveText(
      String(res.totalQuestions * 10)
    );
    await expect(page.getByTestId("stat-streak")).toHaveText("1");
    await expect(page.getByTestId("stat-placement")).toHaveText("1");
    expect(errors).toEqual([]);
  });

  test("F7.5 Settings inline reset confirmation clears progress without browser dialogs", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await playLessonFlow(page, firstLesson, { accuracy: "all-correct" });

    let nativeDialogs = 0;
    page.on("dialog", (d) => {
      nativeDialogs++;
      void d.dismiss();
    });

    await page.goto("/settings");
    await waitForHydrated(page);
    await page.getByTestId("reset-open").click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByTestId("reset-confirm").click();
    await expect(page.getByTestId("reset-done")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("stat-completed")).toHaveText("0");
    await expect(page.getByTestId("stat-points")).toHaveText("0");
    expect(nativeDialogs).toBe(0);
    expect(errors).toEqual([]);
  });

  test("F7.6 Settings daily XP goal selector persists selected value across reload", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/settings");
    await waitForHydrated(page);

    const goal100 = page
      .getByRole("radio", { name: /100/i })
      .or(page.getByRole("button", { name: /100\s*xp/i }))
      .first();
    await expect(goal100).toBeVisible();
    await goal100.click();

    await page.reload();
    await waitForHydrated(page);
    const stored = await readStoredProgress(page);
    expect(stored?.dailyGoalXp).toBe(100);
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 1 — F8: SEO, Metadata, Sitemap, Robots & Manifest", () => {
  test("F8.1 public routes expose title, meta description, canonical, and Open Graph tags", async ({
    page,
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
      `/lesson/${firstLesson.slug}`,
    ];

    for (const route of routes) {
      const res = await page.goto(route);
      expect(res?.status(), `${route} status`).toBe(200);
      expect((await page.title()).trim().length).toBeGreaterThan(0);

      const desc = await page
        .locator('meta[name="description"]')
        .getAttribute("content");
      expect(
        (desc ?? "").trim().length,
        `${route} description`
      ).toBeGreaterThan(0);

      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute("href");
      expect(canonical, `${route} canonical`).toBeTruthy();

      const ogTitle = await page
        .locator('meta[property="og:title"]')
        .getAttribute("content");
      expect(
        (ogTitle ?? "").trim().length,
        `${route} og:title`
      ).toBeGreaterThan(0);

      const ogImage = await page
        .locator('meta[property="og:image"]')
        .getAttribute("content");
      expect(
        (ogImage ?? "").trim().length,
        `${route} og:image`
      ).toBeGreaterThan(0);
    }
    expect(errors).toEqual([]);
  });

  test("F8.2 /settings carries noindex robots directive", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/settings");
    const robotsMeta = await page
      .locator('meta[name="robots"]')
      .getAttribute("content");
    expect((robotsMeta ?? "").toLowerCase()).toContain("noindex");
    expect(errors).toEqual([]);
  });

  test("F8.3 valid JSON-LD structured data renders on /, /learn, and lesson pages", async ({
    page,
  }) => {
    const errors = watchErrors(page);

    await page.goto("/");
    const homeBlocks = await parseJsonLdBlocks(page);
    expect(homeBlocks.length).toBeGreaterThan(0);
    expect(homeBlocks[0]["@context"]).toBe("https://schema.org");

    await page.goto(`/lesson/${firstLesson.slug}`);
    const lessonBlocks = await parseJsonLdBlocks(page);
    expect(lessonBlocks.length).toBeGreaterThan(0);
    expect(lessonBlocks[0]["@context"]).toBe("https://schema.org");
    expect(lessonBlocks[0]["@type"]).toBe("LearningResource");
    expect(lessonBlocks[0]["isAccessibleForFree"]).toBe(true);
    expect(errors).toEqual([]);
  });

  test("F8.4 /sitemap.xml includes public routes and verified lessons across tiers", async ({
    request,
  }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    const paths = extractSitemapPaths(xml);

    for (const expected of [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/placement",
      "/sources",
      "/about",
    ]) {
      expect(paths).toContain(normalizePath(expected));
    }

    for (const l of catalog.lessons) {
      expect(paths).toContain(normalizePath(`/lesson/${l.slug}`));
    }
  });

  test("F8.5 /robots.txt and /manifest.webmanifest return valid production metadata", async ({
    request,
  }) => {
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toMatch(/Allow:\s*\//i);
    expect(robotsText).toMatch(/Disallow:\s*\/settings/i);
    expect(robotsText).toMatch(/Sitemap:/i);

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name?: string;
      start_url?: string;
      display?: string;
      icons?: unknown[];
    };
    expect(manifest.name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toBeTruthy();
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons?.length ?? 0).toBeGreaterThan(0);
  });

  test("F8.6 icon, apple-icon, and opengraph-image assets respond HTTP 200", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const iconRes = await request.get("/icon.svg");
    expect(iconRes.status()).toBe(200);

    const ogImage = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(ogImage).toBeTruthy();
    const ogRes = await request.get(toAppRelativeUrl(ogImage!));
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"] ?? "").toMatch(/^image\//i);

    const appleHref = await page
      .locator('link[rel="apple-touch-icon"]')
      .first()
      .getAttribute("href");
    expect(appleHref).toBeTruthy();
    const appleRes = await request.get(toAppRelativeUrl(appleHref!));
    expect(appleRes.status()).toBe(200);
  });
});
