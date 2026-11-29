import { expect, test } from "@playwright/test";

import { getCatalog } from "../../lib/catalog";
import { lessonToChallenges } from "../../lib/challenges";

import {
  browserDayKey,
  clearClientState,
  completeReviewSessionViaUI,
  DESKTOP_VIEWPORT,
  discoverDraftSlugs,
  dismissPracticeModalIfOpen,
  expectAxeClean,
  expectNoBannedText,
  expectNoHorizontalOverflow,
  extractSitemapPaths,
  getFirstGlossaryTermHeading,
  getFirstRegularLesson,
  getOrderLesson,
  getRegularLessonsInTier,
  glossarySearchInput,
  MOBILE_TALL_VIEWPORT,
  normalizePath,
  openAndVerifyPeekSource,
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
const draftSlugs = discoverDraftSlugs(catalog);

test.beforeEach(async ({ page }) => {
  await clearClientState(page);
});

test.describe("Tier 4 — Real-World Learner & Crawler Workloads", () => {
  test("W4.1 new beginner journey: landing -> about -> sources -> placement skip -> learn -> 2 Tier-1 lessons + reload", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    const tier1Regular = getRegularLessonsInTier(catalog, 1);
    expect(tier1Regular.length).toBeGreaterThanOrEqual(2);
    const secondLesson = tier1Regular[1];

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Learn Islam through the Qur'an/i
    );
    await expect(page.locator('input[type="password"]')).toHaveCount(0);

    await page
      .locator('footer a[href*="/about"], nav a[href*="/about"]')
      .first()
      .click();
    await expect(page).toHaveURL(routeRegex("/about"));
    await expect(page.locator("main")).toContainText(
      /learn from a qualified teacher/i
    );

    await page.locator('main a[href*="/sources"]').first().click();
    await expect(page).toHaveURL(routeRegex("/sources"));
    expect(
      await page.getByTestId("source-entry").count()
    ).toBeGreaterThanOrEqual(6);

    await page.goto("/");
    await page.getByTestId("cta-placement").click();
    await expect(page).toHaveURL(routeRegex("/placement"));
    await page.getByTestId("placement-skip").click();
    await expect(page).toHaveURL(routeRegex("/learn"));

    await expect(page.getByTestId("tier-1")).toHaveAttribute(
      "data-open",
      "true"
    );
    await expect(page.getByTestId("daily-quests")).toContainText(/0\s*\/\s*20/);

    const r1 = await playLessonFlow(page, firstLesson, {
      accuracy: "all-correct",
    });
    await page.getByTestId("continue").click();
    await expect(page).toHaveURL(routeRegex(`/lesson/${secondLesson.slug}`));

    await playLessonFlow(page, secondLesson, { accuracy: "all-correct" });

    await page.goto("/learn");
    await page.reload();
    await expect(
      page.getByTestId(`lesson-${firstLesson.slug}`)
    ).toHaveAttribute("data-state", "complete");
    await expect(
      page.getByTestId(`lesson-${secondLesson.slug}`)
    ).toHaveAttribute("data-state", "complete");
    expect(
      Number(await page.getByTestId("points").innerText())
    ).toBeGreaterThan(r1.totalQuestions * 10);
    await expect(page.getByTestId("streak")).toHaveText("1");
    await expect(page.getByTestId("daily-quests")).toContainText(/all done!/i);
    expect(errors).toEqual([]);
  });

  test("W4.2 returning learner daily routine: prior-day streak + missed lesson -> daily reset -> Smart Review -> updated streak", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    const yesterday = await browserDayKey(page, -1);
    const yesterdayIso = `${yesterday}T12:00:00.000Z`;
    const tier1Regular = getRegularLessonsInTier(catalog, 1);
    const missedLesson = tier1Regular[1] ?? firstLesson;

    await seedProgress(page, {
      completed: [firstLesson.slug, missedLesson.slug],
      points: 30,
      streak: { count: 2, lastDay: yesterday },
      dailyGoalXp: 20,
      today: { date: yesterday, xp: 20, lessons: 1 },
      lessonStats: {
        [firstLesson.slug]: {
          bestAccuracy: 100,
          attempts: 1,
          lastPracticedAt: yesterdayIso,
        },
        [missedLesson.slug]: {
          bestAccuracy: 50,
          attempts: 1,
          lastPracticedAt: yesterdayIso,
        },
      },
      missedSlugs: [missedLesson.slug],
      bookmarks: [],
    });

    await page.goto("/learn");
    await expect(page.getByTestId("points")).toHaveText("30");
    await expect(page.getByTestId("streak")).toHaveText("2");
    await expect(page.getByTestId("daily-quests")).toContainText(/0\s*\/\s*20/);
    await expect(page.getByTestId("daily-quests")).toContainText(/0\s*\/\s*1/);

    await page
      .getByRole("navigation", { name: /main/i })
      .getByRole("link", { name: /review/i })
      .click();
    await expect(page).toHaveURL(routeRegex("/review"));

    const answered = await completeReviewSessionViaUI(page, catalog, {
      right: true,
    });
    expect(answered).toBeGreaterThan(0);

    await page.goto("/learn");
    await page.reload();
    const stored = await readStoredProgress(page);
    expect(stored?.missedSlugs ?? []).not.toContain(missedLesson.slug);
    expect(stored?.streak.count).toBeGreaterThanOrEqual(3);
    expect(stored?.points ?? 0).toBeGreaterThan(30);
    expect(errors).toEqual([]);
  });

  test("W4.3 scholarly reader journey: /glossary -> linked lesson -> View source peek & attribution -> Bookmark -> /review Saved Quotes -> /sources", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);

    await page.goto("/glossary");
    await waitForHydrated(page);
    expectNoBannedText(await page.locator("main").innerText(), "/glossary");

    const firstHeading = await getFirstGlossaryTermHeading(page);
    const token = firstHeading.split(/\s+/)[0] ?? "";
    expect(token.length).toBeGreaterThan(0);
    await glossarySearchInput(page).fill(token);

    const lessonLink = page.locator('main a[href*="/lesson/"]').first();
    const href = await lessonLink.getAttribute("href");
    const slug = href?.match(/\/lesson\/([^/?#]+)/)?.[1];
    expect(slug).toBeTruthy();
    const targetLesson = catalog.bySlug.get(slug!);
    expect(targetLesson).toBeDefined();

    await lessonLink.click();
    await waitForHydrated(page);

    const source =
      targetLesson!.sources.find((s) => s.role === "primary") ??
      targetLesson!.sources[0];
    expect(source).toBeDefined();
    await expect(page.getByTestId("citation").first()).toContainText(
      source!.locator
    );
    const extLink = page.getByRole("link", { name: /read the full text/i });
    await expect(extLink).toHaveAttribute("href", /^https:\/\//);
    await expect(extLink).toHaveAttribute("target", "_blank");
    await expect(extLink).toHaveAttribute("rel", /noopener/);
    await toggleBookmarkControl(page);

    for (const c of lessonToChallenges(targetLesson!)) {
      if (c.type === "SOURCE") {
        await page.getByTestId("continue").click();
      } else {
        break;
      }
    }
    await openAndVerifyPeekSource(page, targetLesson!);

    await playLessonFlow(page, targetLesson!, {
      accuracy: "all-correct",
      bookmarkOnSource: false,
      dismissPracticeModal: true,
    });

    await page.goto("/review");
    await waitForHydrated(page);
    await openSavedQuotesTab(page);
    await expect(page.locator("main")).toContainText(
      source!.quote.slice(0, 24)
    );

    await page.goto("/sources");
    await expect(page.locator("main")).toContainText(/CC BY 3\.0/i);
    await expect(page.locator("main")).toContainText(/non-commercial/i);
    expect(errors).toEqual([]);
  });

  test("W4.4 mobile 360x800 dark-mode learner: dark toggle -> UnitBanner Continue CTA -> completion -> axe & zero overflow across 6 routes", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_TALL_VIEWPORT);
    const errors = watchErrors(page);

    await page.goto("/learn");
    await expect(page.getByRole("navigation", { name: /main/i })).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: /mobile navigation/i })
    ).toBeVisible();

    await setThemeViaUI(page, "dark", "toggle");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    const firstBanner = page.getByTestId("unit-banner").first();
    const continueCta = firstBanner
      .locator("a, button")
      .filter({ hasText: /continue|start/i })
      .filter({ visible: true })
      .first();
    await expect(continueCta).toBeVisible();
    await continueCta.click();
    await expect(page).toHaveURL(/\/lesson\/\d+\.\d+\.\d+\/?$/);

    await playLessonFlow(page, firstLesson, { accuracy: "all-correct" });

    for (const route of [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/settings",
      `/lesson/${firstLesson.slug}`,
    ]) {
      await page.goto(route);
      await waitForHydrated(page);
      if (route.startsWith("/lesson/")) {
        await dismissPracticeModalIfOpen(page);
      }
      await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      await expectNoHorizontalOverflow(page, `${route} mobile dark`);
      await expectAxeClean(page, `${route} mobile dark 360x800`);
    }
    expect(errors).toEqual([]);
  });

  test("W4.5 keyboard-only accessible learner: Tab/Enter/Space across SELECT and ORDER challenges + axe WCAG AA", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const errors = watchErrors(page);
    const orderLesson = getOrderLesson(catalog);

    await page.goto(`/lesson/${orderLesson.slug}`);
    await waitForHydrated(page);

    for (const c of lessonToChallenges(orderLesson)) {
      if (c.type === "SOURCE") {
        await page.keyboard.press("Enter");
        continue;
      }

      if (c.type === "SELECT") {
        const targetText = c.options.find((o) => o.correct)?.text ?? "";
        expect(targetText.length).toBeGreaterThan(0);
        const radioCount = await page.getByRole("radio").count();
        for (let i = 0; i < radioCount + 20; i++) {
          await page.keyboard.press("Tab");
          const focused = await page.evaluate(() => ({
            role: document.activeElement?.getAttribute("role") ?? "",
            text: document.activeElement?.textContent ?? "",
          }));
          if (focused.role === "radio" && focused.text.includes(targetText)) {
            await page.keyboard.press("Enter");
            break;
          }
        }
        const selectedRadio = page.getByRole("radio", { checked: true });
        await expect(selectedRadio).toContainText(targetText);
        await expect(page.getByTestId("footer")).toHaveAttribute(
          "data-status",
          "none"
        );
      } else {
        expect(
          await page.locator('[role="list"] [role="listitem"]').count()
        ).toBeGreaterThan(0);
        await expectAxeClean(page, `/lesson/${orderLesson.slug} ORDER`);
        for (const itemText of c.items) {
          let placed = false;
          for (let step = 0; step < 30; step++) {
            await page.keyboard.press("Tab");
            const activeInfo = await page.evaluate(() => ({
              text: document.activeElement?.textContent ?? "",
              testId: document.activeElement?.getAttribute("data-testid") ?? "",
            }));
            if (
              activeInfo.testId.startsWith("pool-") &&
              activeInfo.text.includes(itemText)
            ) {
              await page.keyboard.press("Space");
              placed = true;
              break;
            }
          }
          expect(placed, `Placed ORDER item "${itemText}" via keyboard`).toBe(
            true
          );
        }
      }

      let isCheckFocused = false;
      for (let t = 0; t < 30; t++) {
        isCheckFocused = await page.evaluate(
          () => document.activeElement?.getAttribute("data-testid") === "check"
        );
        if (isCheckFocused) break;
        await page.keyboard.press("Tab");
      }
      expect(isCheckFocused, "Check button must be focused before Enter").toBe(
        true
      );
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("footer")).toHaveAttribute(
        "data-status",
        "correct"
      );
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve())
              )
            )
          )
      );
      await page.keyboard.press("Enter");
    }

    await expect(page.getByTestId("lesson-done")).toBeVisible();
    await expectAxeClean(page, `/lesson/${orderLesson.slug} done`);
    expect(errors).toEqual([]);
  });

  test("W4.6 search-engine and static-host readiness crawler validates sitemap, robots, manifest, SEO, JSON-LD, and safety", async ({
    page,
    request,
  }) => {
    const errors = watchErrors(page);

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toMatch(/Disallow:\s*\/settings/i);
    expect(robotsText).toMatch(/Sitemap:/i);

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name?: string;
      start_url?: string;
      icons?: unknown[];
    };
    expect(manifest.name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect((manifest.icons ?? []).length).toBeGreaterThan(0);

    const smRes = await request.get("/sitemap.xml");
    expect(smRes.status()).toBe(200);
    const sitemapPaths = extractSitemapPaths(await smRes.text());
    expect(sitemapPaths).not.toContain("/settings");

    for (const draft of draftSlugs) {
      expect(sitemapPaths).not.toContain(`/lesson/${draft}`);
      expect((await request.get(`/lesson/${draft}`)).status()).toBe(404);
    }
    expect((await request.get("/does-not-exist-404")).status()).toBe(404);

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
      ...sitemapPaths,
    ];
    while (queue.length > 0) {
      const next = queue.shift()!;
      const norm = normalizePath(next);
      if (seen.has(norm)) continue;
      seen.add(norm);
      const res = await request.get(next);
      expect(res.status(), next).toBe(200);
      const html = await res.text();
      expectNoBannedText(html, next, true);
      for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
        if (!m[1].startsWith("/_next") && !seen.has(normalizePath(m[1]))) {
          queue.push(m[1]);
        }
      }
    }

    const sampledPages = [
      "/",
      "/learn",
      "/review",
      "/glossary",
      "/sources",
      "/about",
      "/placement",
      "/settings",
      `/lesson/${firstLesson.slug}`,
    ];
    for (const route of sampledPages) {
      await page.goto(route);
      expect((await page.title()).trim().length, route).toBeGreaterThan(0);
      expect(
        await page.locator('meta[name="description"]').getAttribute("content"),
        route
      ).toBeTruthy();
      expect(
        await page.locator('link[rel="canonical"]').getAttribute("href"),
        route
      ).toBeTruthy();
      const ogImg = await page
        .locator('meta[property="og:image"]')
        .getAttribute("content");
      expect(ogImg, route).toBeTruthy();
      expect(
        (await request.get(toAppRelativeUrl(ogImg!))).status(),
        `${route} og:image`
      ).toBe(200);
      expect(await page.locator('input[type="password"]').count()).toBe(0);

      const extLinks = await page.locator('a[href^="http"]').evaluateAll((as) =>
        as.map((a) => ({
          href: a.getAttribute("href") ?? "",
          target: a.getAttribute("target") ?? "",
          rel: a.getAttribute("rel") ?? "",
        }))
      );
      for (const link of extLinks) {
        expect(link.href).toMatch(/^https:\/\//);
        if (link.target === "_blank") expect(link.rel).toMatch(/noopener/);
      }
    }

    await page.goto("/settings");
    expect(
      (
        (await page.locator('meta[name="robots"]').getAttribute("content")) ??
        ""
      ).toLowerCase()
    ).toContain("noindex");

    await page.goto("/");
    const homeLd = await parseJsonLdBlocks(page);
    expect(homeLd.length).toBeGreaterThan(0);
    expect(homeLd[0]["@context"]).toBe("https://schema.org");

    await page.goto(`/lesson/${firstLesson.slug}`);
    const lessonLd = await parseJsonLdBlocks(page);
    expect(lessonLd.length).toBeGreaterThan(0);
    expect(lessonLd[0]["@type"]).toBe("LearningResource");
    expect(errors).toEqual([]);
  });
});
