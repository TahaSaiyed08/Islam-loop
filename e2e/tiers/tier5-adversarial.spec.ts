import { expect, test } from "@playwright/test";

import { getCatalog } from "../../lib/catalog";
import { lessonToChallenges } from "../../lib/challenges";

import {
  clearClientState,
  completeReviewSessionViaUI,
  DESKTOP_VIEWPORT,
  expectNoHorizontalOverflow,
  getFirstRegularLesson,
  getOrderLesson,
  getPrimarySourceLesson,
  learnSearchInput,
  MOBILE_TALL_VIEWPORT,
  readStoredTheme,
  routeRegex,
  seedProgress,
  THEME_STORAGE_KEY,
  waitForHydrated,
  watchErrors,
} from "./helpers";

const catalog = getCatalog();
const firstLesson = getFirstRegularLesson(catalog);
const primaryLesson = getPrimarySourceLesson(catalog);
const orderLesson = getOrderLesson(catalog);
const tier1Lessons =
  catalog.tiers.find((t) => t.tier === 1)?.lessons.map((l) => l.slug) ?? [];

test.beforeEach(async ({ page }) => {
  await clearClientState(page);
});

test.describe("Tier 5 — Adversarial Regression & Hardening", () => {
  test("T5.1 mobile sidebar closes automatically after navigating via menu links", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(MOBILE_TALL_VIEWPORT);

    await page.goto("/learn");
    await waitForHydrated(page);

    await page.getByRole("button", { name: "Open menu" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("link", { name: "Sources" }).click();
    await expect(page).toHaveURL(routeRegex("/sources"));
    await expect(dialog).toBeHidden();
    await expectNoHorizontalOverflow(page, "T5.1 /sources");

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(routeRegex("/settings"));
    await expect(dialog).toBeHidden();
    await expectNoHorizontalOverflow(page, "T5.1 /settings");

    expect(errors).toEqual([]);
  });

  test("T5.2 ThemeToggle reflects effective dark state in system mode and reacts to color-scheme changes", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await page.emulateMedia({ colorScheme: "dark" });

    await page.goto("/learn");
    await page.evaluate(
      (k) => localStorage.setItem(k, "system"),
      THEME_STORAGE_KEY
    );
    await page.reload();
    await waitForHydrated(page);

    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    const toggle = page
      .getByTestId("theme-toggle")
      .filter({ visible: true })
      .first();
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light mode");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toContainText(/light mode/i);

    // Media query switches to light while in system mode -> toggle updates reactively
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    await expect(toggle).toHaveAttribute("aria-label", "Switch to dark mode");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    // Back to dark in system mode -> click switches cleanly to explicit light
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await toggle.click();
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    expect(await readStoredTheme(page)).toBe("light");
    expect(errors).toEqual([]);
  });

  test("T5.3 ScrollToCurrent re-queries active node after hydration and /learn filter + clear", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(DESKTOP_VIEWPORT);

    await seedProgress(page, {
      completed: tier1Lessons,
      placement: {
        startTier: 2,
        answeredAt: new Date().toISOString(),
        skipped: false,
      },
    });
    await page.goto("/learn");
    await waitForHydrated(page);

    const currentLink = page.locator('[data-current="true"]');
    const currentNode = page.locator('[data-testid="current-lesson"]');
    await expect(currentLink).toBeVisible();
    await expect(currentLink).toHaveAttribute("data-testid", /^lesson-2\./);
    await expect(currentNode).toBeVisible();

    const scrollBtn = page.getByTestId("scroll-to-current");
    await expect(scrollBtn).toBeVisible();
    // At top of page with Tier 2 below fold, button must point DOWN (not stale UP)
    await expect(scrollBtn.locator("svg.lucide-arrow-down")).toBeVisible();
    await expect(scrollBtn.locator("svg.lucide-arrow-up")).toHaveCount(0);

    await scrollBtn.click();
    await expect(currentNode).toBeInViewport();

    // Filter to zero matches -> current node unmounts -> scroll button hides
    const search = learnSearchInput(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await search.fill("zzzzz-no-match-xyz");
    await expect(currentNode).toHaveCount(0);
    await expect(scrollBtn).toBeHidden();

    // Clear filters -> current node remounts -> scroll button re-attaches cleanly
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(currentNode).toBeVisible();
    await expect(scrollBtn).toBeVisible();
    await expect(scrollBtn.locator("svg.lucide-arrow-down")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("T5.4 PlacementQuiz blocks keyboard behind ExitModal and modals close on browser Back", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(DESKTOP_VIEWPORT);

    await page.goto("/placement");
    await waitForHydrated(page);

    // Intro screen: ExitModal blocks Enter from starting quiz
    await page.getByRole("button", { name: "Leave placement" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.evaluate((el) => (el as HTMLElement).focus());
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("placement-skip")).toBeVisible();

    await dialog.getByRole("button", { name: "Keep going" }).click();
    await expect(dialog).toBeHidden();
    await page.getByTestId("continue").click();

    // Question 1: ExitModal blocks numeric shortcut "1" from selecting option-0
    await expect(page.getByTestId("option-0")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    await page.getByRole("button", { name: "Leave placement" }).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("1");
    await expect(page.getByTestId("option-0")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    await dialog.getByRole("button", { name: "Keep going" }).click();

    // Browser Back closes ExitModal when navigating away from lesson
    await page.goto("/learn");
    await waitForHydrated(page);
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await page.getByRole("button", { name: "Leave the lesson" }).click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(routeRegex("/learn"));
    await expect(dialog).toBeHidden();

    // Browser Back closes PracticeModal on completed lesson revisit
    await seedProgress(page, { completed: [firstLesson.slug], points: 20 });
    await page.goto("/learn");
    await waitForHydrated(page);
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await expect(
      page.getByRole("dialog", { name: /practice lesson/i })
    ).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(routeRegex("/learn"));
    await expect(page.getByRole("dialog")).toBeHidden();

    expect(errors).toEqual([]);
  });

  test("T5.5 rapid double-click, double-Enter, and click+Enter preserve feedback bar across SELECT, ORDER, and PlacementQuiz", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(DESKTOP_VIEWPORT);

    const waitTwoFrames = () =>
      page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve())
              )
            )
          )
      );

    // 1. SELECT: rapid double-click on Check + rapid double-Enter + sequential Enter
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await page.getByTestId("continue").click();

    await page.getByTestId("option-0").click();
    await page.getByTestId("check").dblclick();

    const footer = page.getByTestId("footer");
    await expect(footer).toHaveAttribute("data-status", /correct|wrong/);
    await expect(page.getByTestId("explanation")).toBeVisible();

    // Sequential click on Continue advances cleanly to Q2
    await page.getByTestId("continue").click();
    await expect(footer).toHaveAttribute("data-status", "none");

    // Rapid double-Enter on Q2 SELECT preserves feedback bar & explanation
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute("data-status", /correct|wrong/);
    await expect(page.getByTestId("explanation")).toBeVisible();

    // Sequential Enter after RAF settle advances cleanly to Q3
    await waitTwoFrames();
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute("data-status", "none");

    // 2. SELECT: click Check followed immediately by Enter preserves feedback bar
    await page.goto(`/lesson/${firstLesson.slug}`);
    await waitForHydrated(page);
    await page.getByTestId("continue").click();
    await page.getByTestId("option-0").click();
    await page.getByTestId("check").click();
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute("data-status", /correct|wrong/);
    await expect(page.getByTestId("explanation")).toBeVisible();

    // 3. ORDER: placing final item auto-focuses Check; rapid double-Enter preserves feedback bar
    const orderChallenges = lessonToChallenges(orderLesson);
    const orderIndex = orderChallenges.findIndex((c) => c.type === "ORDER");
    expect(orderIndex).toBeGreaterThanOrEqual(0);
    await page.goto(`/lesson/${orderLesson.slug}`);
    await waitForHydrated(page);
    for (let i = 0; i < orderIndex; i++) {
      const ch = orderChallenges[i];
      if (ch.type === "SOURCE") {
        await page.getByTestId("continue").click();
      } else if (ch.type === "SELECT") {
        await page.getByTestId("option-0").click();
        await page.getByTestId("check").click();
        await expect(footer).toHaveAttribute("data-status", /correct|wrong/);
        await page.getByTestId("continue").click();
      }
    }
    const orderChallenge = orderChallenges[orderIndex];
    if (orderChallenge.type !== "ORDER") {
      throw new Error("Expected ORDER challenge");
    }
    for (let i = 0; i < orderChallenge.items.length; i++) {
      await page.getByTestId(`pool-${i}`).click();
    }
    await expect(page.getByTestId("check")).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute("data-status", /correct|wrong/);
    await expect(page.getByTestId("explanation")).toBeVisible();

    await waitTwoFrames();
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute(
      "data-status",
      orderIndex === orderChallenges.length - 1 ? "completed" : "none"
    );

    // 4. PlacementQuiz: rapid double-Enter on Q1 preserves feedback bar & explanation
    await page.goto("/placement");
    await waitForHydrated(page);
    await page.getByTestId("continue").click();
    await expect(page.getByText(/Question 1 of/i)).toBeVisible();

    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute("data-status", /correct|wrong/);
    await expect(page.getByTestId("explanation")).toBeVisible();
    await expect(page.getByText(/Question 1 of/i)).toBeVisible();

    await waitTwoFrames();
    await page.keyboard.press("Enter");
    await expect(footer).toHaveAttribute("data-status", "none");
    await expect(page.getByText(/Question 2 of/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("T5.6 lesson close button avoids color transitions and Dialog close target is >= 24x24px", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(DESKTOP_VIEWPORT);

    await page.goto(`/lesson/${primaryLesson.slug}`);
    await waitForHydrated(page);

    const leaveBtn = page.getByRole("button", { name: "Leave the lesson" });
    const transitionProp = await leaveBtn.evaluate(
      (el) => window.getComputedStyle(el).transitionProperty
    );
    expect(transitionProp.split(",").map((s) => s.trim())).not.toContain(
      "color"
    );
    expect(transitionProp.split(",").map((s) => s.trim())).not.toContain("all");

    // Check ExitModal dialog close button size
    await leaveBtn.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const closeBox = await dialog
      .getByRole("button", { name: "Close" })
      .boundingBox();
    expect(closeBox).not.toBeNull();
    expect(closeBox!.width).toBeGreaterThanOrEqual(24);
    expect(closeBox!.height).toBeGreaterThanOrEqual(24);
    await dialog.getByRole("button", { name: "Keep going" }).click();

    // Check Peek Source dialog close button size
    await page.getByTestId("continue").click();
    await page.getByTestId("view-source-btn").click();
    await expect(dialog).toBeVisible();
    const peekCloseBox = await dialog
      .getByRole("button", { name: "Close" })
      .boundingBox();
    expect(peekCloseBox).not.toBeNull();
    expect(peekCloseBox!.width).toBeGreaterThanOrEqual(24);
    expect(peekCloseBox!.height).toBeGreaterThanOrEqual(24);

    expect(errors).toEqual([]);
  });

  test("T5.7 /review keyboard tabs, ORDER review completion, and invalid theme storage recovery", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize(DESKTOP_VIEWPORT);

    // Invalid theme in localStorage recovers cleanly to light
    await page.goto("/");
    await page.evaluate(
      (k) => localStorage.setItem(k, "invalid-theme-mode"),
      THEME_STORAGE_KEY
    );
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

    // Seed an ORDER lesson as missed so /review serves its ORDER challenge
    await seedProgress(page, {
      completed: [orderLesson.slug],
      missedSlugs: [orderLesson.slug],
      lessonStats: {
        [orderLesson.slug]: {
          bestAccuracy: 50,
          attempts: 1,
          lastPracticedAt: new Date(Date.now() - 86_400_000).toISOString(),
        },
      },
    });

    await page.goto("/review");
    await waitForHydrated(page);

    // Keyboard tab switching with ArrowRight / ArrowLeft
    const tabReview = page.getByTestId("tab-review");
    const tabSaved = page.getByTestId("tab-saved");
    await tabReview.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabSaved).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("saved-quotes-empty")).toBeVisible();

    await page.keyboard.press("ArrowLeft");
    await expect(tabReview).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("review-session")).toBeVisible();

    // Complete the review session containing ORDER + SELECT steps
    const answered = await completeReviewSessionViaUI(page, catalog, {
      right: true,
    });
    expect(answered).toBeGreaterThan(0);
    await expect(page.getByTestId("review-summary")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
