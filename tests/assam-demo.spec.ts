import { expect, test } from "@playwright/test";
import route from "../api/demo";

test("serves read-only NASA case provenance without a login", async () => {
  const url = "http://localhost/api/demo";
  const response = await route.fetch(new Request(url));
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.id).toBe("assam-2012");
  expect(body.scenes.map((s: { dateISO: string }) => s.dateISO)).toEqual(["2012-06-18", "2012-07-02"]);
  expect(body).not.toHaveProperty("bounds");
  expect((await route.fetch(new Request(url, { method: "POST" }))).status).toBe(405);
});

test("visitors can compare NASA scenes by keyboard and open the review checklist", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("link", { name: "Open Assam demo" }).click();
  await expect(page.getByRole("heading", { name: "Brahmaputra flood review" })).toBeVisible();
  const images = page.getByRole("img");
  await expect(images).toHaveCount(2);
  await expect.poll(() => images.evaluateAll((elements) =>
    elements.every((node) => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0))).toBe(true);
  await page.getByRole("button", { name: "Swipe slider" }).click();
  const slider = page.getByRole("slider");
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "51% reference image visible");
  await page.getByText("Review checklist", { exact: true }).click();
  await expect(page.getByText(/unknown, not dry/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
