import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { getCatalog, hydrated } from "./helpers";

const PAGES = [
  "/",
  "/learn",
  "/placement",
  "/sources",
  "/about",
  "/settings",
  "/lesson/1.1.1",
];

for (const path of PAGES) {
  test(`axe finds no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`
      )
    ).toEqual([]);
  });
}

test("axe: lesson question, feedback and done screens", async ({ page }) => {
  const lesson = getCatalog().bySlug.get("1.1.1")!;
  await page.goto(`/lesson/${lesson.slug}`);
  await hydrated(page);
  const run = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`
    );
  const found: string[] = [];
  found.push(...(await run())); // source card
  await page.getByTestId("continue").click();

  for (const [i, q] of lesson.questions.entries()) {
    if (i === 0) {
      found.push(...(await run())); // question
      if (q.type === "select") {
        await page.getByTestId(`option-${(q.correct + 1) % 3}`).click();
      } else {
        for (let idx = q.items.length - 1; idx >= 0; idx--) {
          await page.getByTestId(`pool-${idx}`).click();
        }
      }
      await page.getByTestId("check").click(); // wrong answer: red feedback panel
      await expect(page.getByTestId("footer")).toHaveAttribute(
        "data-status",
        "wrong"
      );
      found.push(...(await run()));
    } else {
      if (q.type === "select") {
        await page.getByTestId(`option-${q.correct}`).click();
      } else {
        for (let idx = 0; idx < q.items.length; idx++) {
          await page.getByTestId(`pool-${idx}`).click();
        }
      }
      await page.getByTestId("check").click(); // right answer: green feedback panel
      await expect(page.getByTestId("footer")).toHaveAttribute(
        "data-status",
        "correct"
      );
      found.push(...(await run()));
    }
    await page.getByTestId("continue").click();
  }

  await expect(page.getByTestId("lesson-done")).toBeVisible();
  found.push(...(await run())); // done screen
  expect(found).toEqual([]);
});

test("keyboard: a lesson can be played with the keyboard alone", async ({
  page,
}) => {
  const total = getCatalog().bySlug.get("1.1.1")!.questions.length;
  await page.goto("/lesson/1.1.1");
  await hydrated(page);
  await page.keyboard.press("Enter"); // source -> questions
  for (let i = 0; i < total; i++) {
    await page.keyboard.press("1"); // choose option 1
    await page.keyboard.press("Enter"); // check
    await expect(page.getByTestId("footer")).toHaveAttribute(
      "data-status",
      /correct|wrong/
    );
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
          )
        )
    );
    await page.keyboard.press("Enter"); // continue
  }
  await expect(page.getByTestId("lesson-done")).toBeVisible();
});
