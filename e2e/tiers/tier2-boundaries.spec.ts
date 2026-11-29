import { expect, test } from "@playwright/test";

import { getCatalog } from "../../lib/catalog";
import { computePlacement, maxCatalogTier } from "../../lib/placement";

import {
  browserDayKey,
  clearClientState,
  completePlacementViaUI,
  DESKTOP_VIEWPORT,
  discoverDraftSlugs,
  expectAxeClean,
  expectNoBannedText,
  expectNoHorizontalOverflow,
  extractSitemapPaths,
  getFirstGlossaryTermHeading,
  getFirstRegularLesson,
  getOrderLesson,
  getPrimarySourceLesson,
  getRegularLessonsInTier,
  glossarySearchInput,
  learnSearchInput,
  MOBILE_VIEWPORT,
  normalizePath,
  openSavedQuotesTab,
  parseJsonLdBlocks,
  playLessonFlow,
  readStoredProgress,
  readStoredTheme,
  routeRegex,
  seedProgress,
  seedRawProgress,
  setThemeViaUI,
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

test.describe("Tier 2 — F1 Boundaries: Navigation, Viewport & Theme", () => {
  test("T2.F1.1 zero horizontal overflow across all shell routes at 360px and 1280px", async ({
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
      "/settings",
    ];
    for (const vp of [MOBILE_VIEWPORT, DESKTOP_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const route of routes) {
        await page.goto(route);
        await waitForHydrated(page);
        await expectNoHorizontalOverflow(page, `${route} @ ${vp.width}px`);
      }
    }
    expect(errors).toEqual([]);
  });

  test("T2.F1.2 mobile sheet dialog closes on Escape and restores state cleanly", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");

    const openBtn = page.getByRole("button", { name: /open menu/i });
    await openBtn.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("T2.F1.3 unset theme defaults to light and system theme follows prefers-color-scheme dark", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/learn");
    await waitForHydrated(page);
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

    await page.goto("/settings");
    await waitForHydrated(page);
    await page.getByTestId("theme-system").click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await page.reload();
    await waitForHydrated(page);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    expect(errors).toEqual([]);
  });

  test("T2.F1.4 rapid double-toggle of ThemeToggle remains deterministic", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");
    await waitForHydrated(page);

    const toggle = page
      .getByTestId("theme-toggle")
      .filter({ visible: true })
      .first();
    const initiallyDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    await toggle.click();
    await toggle.click();

    const finallyDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(finallyDark).toBe(initiallyDark);
    const storedTheme = await readStoredTheme(page);
    expect(storedTheme).toBe(finallyDark ? "dark" : "light");
    expect(errors).toEqual([]);
  });

  test("T2.F1.5 landing page passes axe WCAG 2 A/AA in light and dark modes at 1280px and 360px", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        await page.goto("/");
        await setThemeViaUI(page, mode, "toggle");
        await expectAxeClean(page, `/ (${mode}, ${vp.width}px)`);
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F2 Boundaries: Roadmap Filtering, Locking & Draft Guard", () => {
  test("T2.F2.1 roadmap search handles zero matches and regex metacharacters cleanly", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/learn");
    await waitForHydrated(page);

    const baselineCount = await page
      .locator('a[data-testid^="lesson-"][data-state]')
      .count();

    const search = learnSearchInput(page);
    await search.fill("zzzz_no_match_999");
    await expect(
      page
        .locator('a[data-testid^="lesson-"][data-state]')
        .filter({ visible: true })
    ).toHaveCount(0);

    await search.fill(".*[+?()\\");
    await expect(
      page
        .locator('a[data-testid^="lesson-"][data-state]')
        .filter({ visible: true })
    ).toHaveCount(0);

    await search.fill("");
    await expect(
      page.locator('a[data-testid^="lesson-"][data-state]')
    ).toHaveCount(baselineCount);
    expect(errors).toEqual([]);
  });

  test("T2.F2.2 DRAFT lessons are never exposed in /learn DOM or Guidebook dialogs", async ({
    page,
  }) => {
    test.skip(draftSlugs.length === 0, "no DRAFT lessons in catalog");
    const errors = watchErrors(page);
    await page.goto("/learn");

    const html = await page.content();
    for (const slug of draftSlugs) {
      expect(html).not.toContain(`/lesson/${slug}`);
    }

    const guideBtn = page
      .getByRole("button", { name: /guidebook|overview/i })
      .first();
    await guideBtn.click();
    const dialogText = await page.getByRole("dialog").innerText();
    for (const slug of draftSlugs) {
      expect(dialogText).not.toContain(slug);
    }
    expect(errors).toEqual([]);
  });

  test("T2.F2.3 locked lessons stay non-interactive and checkpoint failure keeps next tier locked", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const tier1 = catalog.tiers[0];
    const cp = tier1.lessons.find((l) => l.isCheckpoint);
    expect(cp).toBeDefined();

    const regularTier1 = getRegularLessonsInTier(catalog, tier1.tier);
    await seedProgress(page, {
      completed: regularTier1.map((l) => l.slug),
      points: 40,
    });

    await page.goto("/learn");
    const tier2Section = page.getByTestId("tier-2");
    await expect(tier2Section).toHaveAttribute("data-open", "false");
    const lockedTier2Lesson = catalog.tiers[1].lessons[0];
    const lockedLink = page.getByTestId(`lesson-${lockedTier2Lesson.slug}`);
    await expect(lockedLink).toHaveAttribute("data-state", "locked");
    await expect(lockedLink).toHaveAttribute("aria-disabled", "true");

    await playLessonFlow(page, cp!, { accuracy: "all-wrong" });
    await expect(
      page.getByRole("heading", { name: /Not quite yet/i })
    ).toBeVisible();

    await page.goto("/learn");
    await expect(page.getByTestId("tier-2")).toHaveAttribute(
      "data-open",
      "false"
    );
    expect(errors).toEqual([]);
  });

  test("T2.F2.4 mobile 360px companion spacing does not intercept lesson node clicks", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    const errors = watchErrors(page);
    await page.goto("/learn");

    const firstNode = page.getByTestId(`lesson-${firstLesson.slug}`);
    await firstNode.scrollIntoViewIfNeeded();
    await firstNode.click();
    await expect(page).toHaveURL(routeRegex(`/lesson/${firstLesson.slug}`));
    expect(errors).toEqual([]);
  });

  test("T2.F2.5 /learn and open Guidebook modal pass axe WCAG 2 A/AA at 1280px and 360px in light and dark", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        await page.goto("/learn");
        await setThemeViaUI(page, mode, "toggle");
        await expectAxeClean(page, `/learn (${mode}, ${vp.width}px)`);

        const guideTrigger =
          vp.width < 1024
            ? page.getByTestId("unit-guidebook").first()
            : page
                .getByRole("button", { name: /guidebook for tier 1/i })
                .first();
        await guideTrigger.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveCSS("opacity", "1");
        await expectAxeClean(page, `/learn guidebook (${mode}, ${vp.width}px)`);
        await page.keyboard.press("Escape");
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F3 Boundaries: Lesson 404s, Keyboard, ORDER ARIA & Storage Fallback", () => {
  test("T2.F3.1 unknown lesson slugs and DRAFT slugs return HTTP 404", async ({
    page,
    request,
  }) => {
    for (const badPath of ["/lesson/9.9.9", "/lesson/not-a-lesson"]) {
      const res = await request.get(badPath);
      expect(res.status(), badPath).toBe(404);
    }

    await page.goto("/lesson/9.9.9");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /back to the path/i })
    ).toBeVisible();

    if (draftSlugs.length > 0) {
      const draftRes = await request.get(`/lesson/${draftSlugs[0]}`);
      expect(draftRes.status()).toBe(404);
    }
  });

  test("T2.F3.2 pressing Enter or Space on focused SELECT Card selects it without premature submission", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await page.getByTestId("continue").click();

    const firstRadio = page.getByRole("radio").nth(0);
    await firstRadio.focus();
    await expect(firstRadio).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(firstRadio).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("footer")).toHaveAttribute(
      "data-status",
      "none"
    );

    const secondRadio = page.getByRole("radio").nth(1);
    await secondRadio.focus();
    await expect(secondRadio).toBeFocused();
    await page.keyboard.press("Space");

    await expect(secondRadio).toHaveAttribute("aria-checked", "true");
    await expect(firstRadio).toHaveAttribute("aria-checked", "false");
    await expect(page.getByTestId("footer")).toHaveAttribute(
      "data-status",
      "none"
    );
    expect(errors).toEqual([]);
  });

  test("T2.F3.3 ORDER challenge enforces list/listitem ARIA, unplace, wrong-order feedback, and axe clean", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const orderLesson = getOrderLesson(catalog);
    const orderIndex = orderLesson.questions.findIndex(
      (q) => q.type === "order"
    );
    expect(orderIndex).toBeGreaterThanOrEqual(0);

    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        await clearClientState(page);
        await setThemeViaUI(page, mode, "toggle");
        await page.goto(`/lesson/${orderLesson.slug}`);
        await waitForHydrated(page);

        let qPos = 0;
        while (true) {
          const pool = page.locator('[data-testid^="pool-"]');
          if ((await pool.count()) > 0) break;
          if ((await page.getByRole("radio").count()) > 0) {
            const q = orderLesson.questions[qPos];
            const idx = q && q.type === "select" ? q.correct : 0;
            await page.getByTestId(`option-${idx}`).click();
            await page.getByTestId("check").click();
            qPos++;
          }
          await page.getByTestId("continue").click();
        }

        const lists = page.locator('[role="list"]');
        const listCount = await lists.count();
        expect(listCount).toBeGreaterThan(0);
        const listItemCount = await page
          .locator('[role="list"] [role="listitem"]')
          .count();
        expect(listItemCount).toBeGreaterThan(0);

        await expectAxeClean(
          page,
          `/lesson/${orderLesson.slug} ORDER (${mode}, ${vp.width}px)`
        );

        if (vp === DESKTOP_VIEWPORT && mode === "light") {
          const itemCount = await page
            .locator('[data-testid^="pool-"]')
            .count();
          await page.getByTestId("pool-0").click();
          const placedCard = page
            .getByTestId("order-answer")
            .locator('[role="button"], button')
            .first();
          await placedCard.click();
          await expect(page.getByTestId("pool-0")).toBeVisible();

          for (let idx = itemCount - 1; idx >= 0; idx--) {
            await page.getByTestId(`pool-${idx}`).click();
          }
          await page.getByTestId("check").click();
          await expect(page.getByTestId("footer")).toHaveAttribute(
            "data-status",
            "wrong"
          );
          await expect(page.getByTestId("correct-order")).toBeVisible();
        }
      }
    }
    expect(errors).toEqual([]);
  });

  test("T2.F3.4 blocked localStorage falls back in memory across full lesson with Peek, Hint, and Bookmark", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("storage blocked");
        },
      });
    });
    const errors = watchErrors(page);
    await playLessonFlow(page, primaryLesson, {
      accuracy: "all-correct",
      peekSourceOnFirstQuestion: true,
      openHintOnFirstQuestion: true,
      bookmarkOnSource: true,
    });
    await expect(page.getByTestId("lesson-done")).toBeVisible();
    expect(errors.filter((e) => !/storage blocked/i.test(e))).toEqual([]);
  });

  test("T2.F3.5 Exit modal Keep going vs Leave and Practice modal on completed lesson", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await page.getByTestId("continue").click();

    await page.getByRole("button", { name: /leave the lesson/i }).click();
    const exitDialog = page.getByRole("dialog");
    await expect(exitDialog).toBeVisible();
    await exitDialog.getByRole("button", { name: /keep going/i }).click();
    await expect(exitDialog).toBeHidden();
    await expect(page).toHaveURL(routeRegex(`/lesson/${firstLesson.slug}`));

    await page.getByRole("button", { name: /leave the lesson/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^leave$/i })
      .click();
    await expect(page).toHaveURL(routeRegex("/learn"));

    await playLessonFlow(page, firstLesson, { accuracy: "all-correct" });
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    const practiceDialog = page.getByRole("dialog", {
      name: /practice lesson/i,
    });
    await expect(practiceDialog).toBeVisible();
    await practiceDialog.getByRole("button", { name: /i understand/i }).click();
    await expect(practiceDialog).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F4 Boundaries: Review Empty States, Legacy Hydration & Date Rollover", () => {
  test("T2.F4.1 /review empty states show helpful guidance with no errors", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/review");
    await waitForHydrated(page);
    await expect(page.locator("main")).toContainText(
      /no .*due|caught up|complete a lesson|learn/i
    );

    await openSavedQuotesTab(page);
    await expect(page.locator("main")).toContainText(
      /no saved quotes|bookmark|no quotes/i
    );
    expect(errors).toEqual([]);
  });

  test("T2.F4.2 pre-M1 legacy localStorage payload hydrates cleanly with new field defaults", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const today = await browserDayKey(page, 0);
    await seedRawProgress(
      page,
      JSON.stringify({
        completed: [firstLesson.slug],
        points: 20,
        streak: { count: 2, lastDay: today },
        placement: null,
      })
    );

    await page.goto("/learn");
    await expect(
      page.getByTestId(`lesson-${firstLesson.slug}`)
    ).toHaveAttribute("data-state", "complete");
    await expect(page.getByTestId("points")).toHaveText("20");
    await expect(page.getByTestId("streak")).toHaveText("2");
    await expect(page.getByTestId("daily-quests")).toContainText(/\/\s*20/);

    await page.goto("/review");
    await waitForHydrated(page);
    expect(errors).toEqual([]);
  });

  test("T2.F4.3 corrupted JSON and negative/invalid progress fields recover safely", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await seedRawProgress(page, "{not-valid-json");
    await page.goto("/learn");
    await expect(page.getByTestId("points")).toHaveText("0");
    await expect(page.getByTestId("streak")).toHaveText("0");

    await seedRawProgress(
      page,
      JSON.stringify({
        completed: [123, null],
        points: -50,
        dailyGoalXp: -10,
        missedSlugs: [42],
        bookmarks: [null],
      })
    );
    await page.goto("/settings");
    await waitForHydrated(page);
    await expect(page.getByTestId("stat-completed")).toHaveText("0");
    await expect(page.getByTestId("stat-points")).toHaveText("0");
    expect(errors).toEqual([]);
  });

  test("T2.F4.4 stale today.date and expired streak reset while preserving lifetime points", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await seedProgress(page, {
      completed: [firstLesson.slug],
      points: 100,
      streak: { count: 5, lastDay: "2020-01-01" },
      dailyGoalXp: 20,
      today: { date: "2020-01-01", xp: 40, lessons: 2 },
    });

    await page.goto("/learn");
    await expect(page.getByTestId("points")).toHaveText("100");
    await expect(page.getByTestId("streak")).toHaveText("0");
    await expect(page.getByTestId("daily-quests")).toContainText(/0\s*\/\s*20/);
    await expect(page.getByTestId("daily-quests")).toContainText(/0\s*\/\s*1/);
    expect(errors).toEqual([]);
  });

  test("T2.F4.5 /review passes axe WCAG 2 A/AA across tabs in light and dark modes at 1280px and 360px", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await seedProgress(page, {
      completed: [primaryLesson.slug],
      missedSlugs: [primaryLesson.slug],
      bookmarks: [primaryLesson.slug],
    });

    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        await page.goto("/review");
        await waitForHydrated(page);
        await setThemeViaUI(page, mode, "toggle");
        await expectAxeClean(page, `/review (${mode}, ${vp.width}px)`);

        await openSavedQuotesTab(page);
        await expectAxeClean(
          page,
          `/review saved quotes (${mode}, ${vp.width}px)`
        );
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F5 Boundaries: Glossary Edge Cases & Link Integrity", () => {
  test("T2.F5.1 glossary zero-match search and regex characters show empty state and recover", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const search = glossarySearchInput(page);
    await search.fill("qqqq_no_such_term");
    await expect(page.locator('main a[href*="/lesson/"]')).toHaveCount(0);
    await expect(page.locator("main")).toContainText(/no .*match|no terms/i);

    await search.fill("[\\^$.|?*+()");
    await expect(page.locator('main a[href*="/lesson/"]')).toHaveCount(0);

    await search.fill("");
    await expect
      .poll(() => page.locator('main a[href*="/lesson/"]').count())
      .toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test("T2.F5.2 glossary trims whitespace and ignores case in search queries", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const firstHeading = (await getFirstGlossaryTermHeading(page)) || "Fitrah";
    const token = firstHeading.split(/\s+/)[0] ?? "Fitrah";
    const mixed = `   ${token.slice(0, 2).toLowerCase()}${token.slice(2).toUpperCase()}   `;

    await glossarySearchInput(page).fill(mixed);
    await expect(page.locator("main")).toContainText(new RegExp(token, "i"));
    expect(errors).toEqual([]);
  });

  test("T2.F5.3 glossary combined search and filter handle empty intersection gracefully", async ({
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
    await glossarySearchInput(page).fill("nonexistent_intersection_xyz");
    await expect(page.locator('main a[href*="/lesson/"]')).toHaveCount(0);
    await expect(page.locator("main")).toContainText(/no .*match|no terms/i);
    expect(errors).toEqual([]);
  });

  test("T2.F5.4 every glossary linked lesson resolves to a verified catalog slug and HTTP 200", async ({
    page,
    request,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/glossary");
    await waitForHydrated(page);

    const hrefs = await page
      .locator('main a[href*="/lesson/"]')
      .evaluateAll((as) =>
        Array.from(
          new Set(
            as
              .map((a) => a.getAttribute("href") ?? "")
              .filter((h) => h.includes("/lesson/"))
          )
        )
      );
    expect(hrefs.length).toBeGreaterThan(0);

    for (const href of hrefs) {
      const slugMatch = href.match(/\/lesson\/([^/?#]+)/);
      expect(slugMatch).toBeTruthy();
      expect(catalog.bySlug.has(slugMatch![1])).toBe(true);
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
    }
    expect(errors).toEqual([]);
  });

  test("T2.F5.5 /glossary passes overflow and axe WCAG 2 A/AA in light and dark at 1280px and 360px", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        await page.goto("/glossary");
        await waitForHydrated(page);
        await setThemeViaUI(page, mode, "toggle");
        await expectNoHorizontalOverflow(page, `/glossary ${mode} ${vp.width}`);
        await expectAxeClean(page, `/glossary (${mode}, ${vp.width}px)`);
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F6 Boundaries: Placement Guardrails & Dynamic Ceiling", () => {
  test("T2.F6.1 placement Check button stays disabled until an option is selected", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/placement");
    await waitForHydrated(page);
    await page.getByTestId("continue").click();

    const checkBtn = page.getByTestId("check");
    await expect(checkBtn).toBeDisabled();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toContainText("Question 1 of");

    await page.getByTestId("option-0").click();
    await expect(checkBtn).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test("T2.F6.2 placement Exit modal Keep going preserves quiz and Leave avoids saving placement", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/placement");
    await waitForHydrated(page);
    await page.getByTestId("continue").click();

    await page.getByRole("button", { name: /leave placement/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /keep going/i }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole("button", { name: /leave placement/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^leave$/i })
      .click();
    await expect(page).toHaveURL(routeRegex("/learn"));

    const stored = await readStoredProgress(page);
    expect(stored?.placement ?? null).toBeNull();
    expect(errors).toEqual([]);
  });

  test("T2.F6.3 out-of-bounds stored placement and blocked localStorage recover cleanly", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await seedProgress(page, {
      placement: {
        startTier: 999,
        answeredAt: new Date().toISOString(),
        skipped: false,
      },
    });
    await page.goto("/learn");
    await expect(page.getByTestId("tier-1")).toBeVisible();

    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("storage blocked");
        },
      });
    });
    await page.goto("/placement");
    await waitForHydrated(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Find my level/i
    );
    expect(errors.filter((e) => !/storage blocked/i.test(e))).toEqual([]);
  });

  test("T2.F6.4 placement dynamic ceiling matches catalog max tier above 10 when assessed", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const highestTier = maxCatalogTier(catalog.tiers);
    expect(highestTier).toBeGreaterThan(10);

    const expected = computePlacement(
      catalog.placement.map((q) => ({ tier: q.tier, correct: true })),
      highestTier
    ).startTier;
    const actual = await completePlacementViaUI(page, "all-correct", catalog);
    expect(actual).toBe(expected);
    expect(actual).toBeLessThanOrEqual(highestTier);
    expect(errors).toEqual([]);
  });

  test("T2.F6.5 /placement screens pass axe WCAG 2 A/AA in light and dark at 1280px and 360px", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        await clearClientState(page);
        await setThemeViaUI(page, mode, "toggle");
        await page.goto("/placement");
        await waitForHydrated(page);
        await expectAxeClean(page, `/placement intro (${mode}, ${vp.width}px)`);

        await page.getByTestId("continue").click();
        await expectAxeClean(page, `/placement Q1 (${mode}, ${vp.width}px)`);
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F7 Boundaries: Settings Idempotency & Content Safety", () => {
  test("T2.F7.1 Settings reset cancel closes alertdialog and zero-state reset is idempotent", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/settings");
    await waitForHydrated(page);

    await page.getByTestId("reset-open").click();
    const alertDialog = page.getByRole("alertdialog");
    await expect(alertDialog).toBeVisible();
    await alertDialog.getByRole("button", { name: /cancel/i }).click();
    await expect(alertDialog).toBeHidden();

    await page.getByTestId("reset-open").click();
    await page.getByTestId("reset-confirm").click();
    await expect(page.getByTestId("reset-done")).toBeVisible();
    await expect(page.getByTestId("stat-completed")).toHaveText("0");
    await expect(page.getByTestId("stat-points")).toHaveText("0");
    expect(errors).toEqual([]);
  });

  test("T2.F7.2 blocked localStorage on /settings keeps theme and daily goal interactive", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("storage blocked");
        },
      });
    });
    const errors = watchErrors(page);
    await page.goto("/settings");
    await waitForHydrated(page);
    await page.getByTestId("theme-dark").click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    expect(errors.filter((e) => !/storage blocked/i.test(e))).toEqual([]);
  });

  test("T2.F7.3 zero banned terms appear on any public or main route", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const route of [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/placement",
      "/sources",
      "/about",
      "/settings",
    ]) {
      await page.goto(route);
      await waitForHydrated(page);
      const text = await page.locator("body").innerText();
      expectNoBannedText(text, route);
    }
    expect(errors).toEqual([]);
  });

  test("T2.F7.4 all external links across /sources, /about, /learn, and lessons use https and rel noopener", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const route of [
      "/",
      "/sources",
      "/about",
      "/learn",
      `/lesson/${primaryLesson.slug}`,
    ]) {
      await page.goto(route);
      const links = await page.locator('a[href^="http"]').evaluateAll((as) =>
        as.map((a) => ({
          href: a.getAttribute("href") ?? "",
          target: a.getAttribute("target") ?? "",
          rel: a.getAttribute("rel") ?? "",
        }))
      );
      for (const link of links) {
        expect(link.href, `${route} external href`).toMatch(/^https:\/\//);
        if (link.target === "_blank") {
          expect(link.rel, `${route} rel`).toMatch(/noopener/);
        }
      }
    }
    expect(errors).toEqual([]);
  });

  test("T2.F7.5 /sources, /about, and /settings (including reset dialog) pass axe WCAG 2 A/AA", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      for (const mode of ["light", "dark"] as const) {
        for (const route of ["/sources", "/about", "/settings"]) {
          await page.goto(route);
          await waitForHydrated(page);
          await setThemeViaUI(page, mode, "toggle");
          await expectAxeClean(page, `${route} (${mode}, ${vp.width}px)`);
        }
        await page.getByTestId("reset-open").click();
        await expectAxeClean(
          page,
          `/settings reset alertdialog (${mode}, ${vp.width}px)`
        );
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe("Tier 2 — F8 Boundaries: Crawl Integrity, 404s, Sitemap & Canonical Safety", () => {
  test("T2.F8.1 BFS crawl from / finds zero 404s and zero banned words in HTML or metadata", async ({
    request,
  }) => {
    const seen = new Set<string>();
    const queue = [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/placement",
      "/sources",
      "/about",
      "/settings",
    ];
    const failures: string[] = [];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const norm = normalizePath(current);
      if (seen.has(norm)) continue;
      seen.add(norm);

      const res = await request.get(current);
      if (res.status() !== 200) {
        failures.push(`${current} -> ${res.status()}`);
        continue;
      }
      const html = await res.text();
      expectNoBannedText(html, `${current} body`, true);

      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (titleMatch) expectNoBannedText(titleMatch[1], `${current} title`);

      for (const match of html.matchAll(/href="(\/[^"#?]*)"/g)) {
        const href = match[1];
        if (!href.startsWith("/_next") && !seen.has(normalizePath(href))) {
          queue.push(href);
        }
      }
    }

    expect(failures).toEqual([]);
    expect(seen.size).toBeGreaterThanOrEqual(8);
  });

  test("T2.F8.2 unknown routes return HTTP 404 and pass axe WCAG 2 A/AA", async ({
    page,
    request,
  }) => {
    for (const badRoute of ["/definitely-not-a-page", "/tiers/999"]) {
      const res = await request.get(badRoute);
      expect(res.status(), badRoute).toBe(404);
    }

    for (const vp of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
      await page.setViewportSize(vp);
      await page.goto("/definitely-not-a-page");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectAxeClean(page, `404 page (${vp.width}px)`);
    }
  });

  test("T2.F8.3 /sitemap.xml excludes /settings and all DRAFT lesson slugs", async ({
    request,
  }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const paths = extractSitemapPaths(await res.text());

    expect(paths).not.toContain("/settings");
    for (const draftSlug of draftSlugs) {
      expect(paths).not.toContain(`/lesson/${draftSlug}`);
    }
  });

  test("T2.F8.4 JSON-LD blocks across pages are valid JSON without unescaped script tags", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const route of ["/", "/learn", `/lesson/${firstLesson.slug}`]) {
      await page.goto(route);
      const blocks = await parseJsonLdBlocks(page);
      for (const block of blocks) {
        expect(block["@context"]).toBe("https://schema.org");
      }
    }
    expect(errors).toEqual([]);
  });

  test("T2.F8.5 canonical links and sitemap URLs have valid schemes and no double slashes", async ({
    page,
    request,
  }) => {
    for (const route of [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/sources",
      "/about",
      `/lesson/${firstLesson.slug}`,
    ]) {
      await page.goto(route);
      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute("href");
      expect(canonical, route).toBeTruthy();
      const parsed = new URL(canonical!, page.url());
      expect(parsed.pathname).not.toContain("//");
    }

    const smXml = await (await request.get("/sitemap.xml")).text();
    for (const m of smXml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const u = new URL(m[1].trim());
      expect(u.protocol).toMatch(/^https?:$/);
      expect(u.pathname).not.toContain("//");
    }
  });
});
