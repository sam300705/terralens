import { expect, test } from "@playwright/test";
import route from "../api/demo";

test("exposes independently sourced radar metadata and display provenance", async () => {
  const radar = await route.fetch(new Request("http://localhost/api/demo?case=silchar"));
  expect(radar.status).toBe(200);
  const data = await radar.json();
  expect(data.id).toBe("silchar-2022");
  expect(data.status).toBe("imagery-rendered");
  expect(data.acquisition).toMatchObject({ relativeOrbit: 41, frame: 75 });
  expect(data.scenes.map((s: { acquiredAt: string }) => s.acquiredAt)).toEqual(["2022-06-04T11:56:44Z", "2022-06-16T11:56:45Z"]);
  expect(data.render).toMatchObject({ projection: "EPSG:3857", polarization: "VV", dbRange: [-25, 0] });
  expect(data.scenes.every((s: { image?: string }) => s.image?.startsWith("/scenes/silchar-2022/"))).toBe(true);
  expect((await route.fetch(new Request("http://localhost/api/demo?case=other"))).status).toBe(404);
});

test("lets mobile visitors reach the radar record and inspect its sources", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?demo=assam");
  await page.getByRole("link", { name: "Explore Silchar radar" }).click();
  await expect(page.getByRole("heading", { name: "Silchar radar evidence" })).toBeVisible();
  await expect(page.getByText("VV backscatter comparison")).toBeVisible();
  const images = page.getByRole("img");
  await expect(images).toHaveCount(2);
  await expect.poll(() => images.evaluateAll(nodes => nodes.every(n => n instanceof HTMLImageElement && n.complete && n.naturalWidth > 0))).toBe(true);
  await expect(page.getByText("Track 41 · Frame 75")).toBeVisible();
  const first = page.getByText("Catalog ID", { exact: true }).first();
  await first.focus();
  await first.press("Enter");
  await expect(page.getByText(/S1A_IW_GRDH_1SDV_20220604/)).toBeVisible();
  await expect(page.getByRole("link", { name: "View both records in the ASF catalog" })).toHaveAttribute("href", /api\.daac\.asf\.alaska\.edu/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
