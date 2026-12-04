import { expect, test } from "@playwright/test";

test("renders the WebGL workspace and loads a local raster with provenance", async ({ page }) => {
  const errors: string[] = [];
  const externalRequests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (["http:", "https:"].includes(url.protocol) && url.hostname !== "127.0.0.1") {
      externalRequests.push(request.url());
    }
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "TerraLens" })).toBeVisible();
  await expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.getByText("No imagery loaded", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Zoom in" }).click();

  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#a34064";
    context.fillRect(0, 0, 16, 16);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Satellite image").setInputFiles({
    name: "rendering-test.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  const manifest = page.getByLabel("Scene manifest");
  await manifest.setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await page.getByRole("button", { name: "Load scene" }).click();
  await expect(page.getByText("Use a Web Mercator export", { exact: false })).toBeVisible();

  await manifest.setInputFiles({
    name: "rendering-test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      bounds: [76, 19, 78, 21],
      crs: "EPSG:3857",
      source: "Rendering test fixture",
      attribution: "Synthetic test raster",
      acquiredAt: "2025-01-01T00:00:00Z",
    })),
  });
  await page.getByRole("button", { name: "Load scene" }).click();
  await expect(page.getByText("Scene loaded from local files.")).toBeVisible();
  await expect(page.getByText("Synthetic test raster")).toBeVisible();
  await expect.poll(async () => {
    const screenshot = await page.locator(".maplibregl-canvas").screenshot();
    return page.evaluate(async (bytes) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixel = context.getImageData(Math.floor(image.width / 2), Math.floor(image.height / 2), 1, 1);
      image.close();
      return Array.from(pixel.data.slice(0, 3));
    }, Array.from(screenshot));
  }).toEqual([163, 64, 100]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "Offline imagery" })).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.getByRole("button", { name: "Clear scene" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Scene cleared." })).toBeVisible();
  await expect(page.getByText("No imagery loaded", { exact: false })).toBeVisible();
  await expect(page.getByText("Synthetic test raster")).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(externalRequests).toEqual([]);
});

test("orders local acquisitions and synchronizes comparison maps", async ({ page }) => {
  await page.goto("/");
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    canvas.getContext("2d")!.fillRect(0, 0, 16, 16);
    return canvas.toDataURL().split(",")[1];
  });

  for (const [name, acquiredAt] of [
    ["Recent test scene", "2025-03-01T00:00:00Z"],
    ["Older test scene", "2025-01-01T00:00:00Z"],
  ]) {
    await page.getByLabel("Satellite image").setInputFiles({
      name: "test.png", mimeType: "image/png", buffer: Buffer.from(png, "base64"),
    });
    await page.getByLabel("Scene manifest").setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({
        bounds: [76, 19, 78, 21], crs: "EPSG:3857",
        source: name, attribution: "Synthetic test fixture", acquiredAt,
      })),
    });
    await page.getByRole("button", { name: "Load scene" }).click();
    await expect(page.getByRole("region", { name: "Map workspace" }).getByText(name, { exact: false })).toBeVisible();
  }

  const history = page.getByLabel("Active scene");
  await expect(history.getByRole("option").nth(1)).toContainText("Recent test scene");
  await expect(history.getByRole("option").nth(2)).toContainText("Older test scene");
  const reference = page.getByLabel("Compare with");
  await reference.selectOption({ label: "2025-03-01T00:00:00Z · Recent test scene" });
  const activeMap = page.getByRole("region", { name: "Active map" });
  const referenceMap = page.getByRole("region", { name: "Reference map" });
  await expect(page.getByTestId("reference-map")).toHaveAttribute("data-ready", "true");
  await expect(activeMap.getByText("Older test scene", { exact: false })).toBeVisible();
  await expect(referenceMap.getByText("Recent test scene", { exact: false })).toBeVisible();
  const canvas = referenceMap.locator(".maplibregl-canvas");
  const before = await canvas.screenshot();
  await activeMap.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(false);

  await reference.selectOption("");
  await expect(referenceMap).toHaveCount(0);
  await expect(history).toHaveValue("2");
});
