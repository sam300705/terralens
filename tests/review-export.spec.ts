import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

for (const sample of [
  { link: "Open Assam demo", id: "assam-2012", dates: ["2012-06-18", "2012-07-02"], source: "NASA Earth Observatory" },
  { link: "Open Silchar demo", id: "silchar-2022", dates: ["2022-06-04T11:56:44Z", "2022-06-16T11:56:45Z"], source: "Microsoft Planetary Computer Sentinel-1 RTC" },
]) {
  test(`${sample.id} exports a local evidence report from the workspace`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("link", { name: sample.link, exact: true }).click();
    const disclosure = page.getByText("Export evidence review", { exact: true });
    await disclosure.focus();
    await disclosure.press("Enter");
    await page.getByLabel("Review status").selectOption("Ready for human review");
    await page.getByLabel("Reviewer notes").fill("Check the acquisition source before deciding.");
    const networkWrites: string[] = [];
    page.on("request", request => {
      if (request.method() !== "GET" && request.method() !== "HEAD") networkWrites.push(request.url());
    });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download review (.txt)", exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(`terralens-${sample.id}-review.txt`);
    const path = await download.path();
    if (!path) throw new Error("Browser did not provide the expected download");
    const report = await readFile(path, "utf8");
    for (const value of [...sample.dates, sample.source, "Ready for human review", "Check the acquisition source", "does not measure flood extent"]) {
      expect(report).toContain(value);
    }
    expect(networkWrites).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
