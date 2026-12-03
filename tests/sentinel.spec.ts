import { expect, test } from "@playwright/test";
import route from "../api/sentinel";

test("the live provider stays unavailable without server credentials", async () => {
  const keys = ["SENTINEL_CLIENT_ID", "SENTINEL_CLIENT_SECRET", "IMAGERY_API_TOKEN"];
  const originals = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  try {
    const response = await route.fetch(new Request("http://localhost/api/sentinel", { method: "POST" }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "Live imagery is unavailable." });
  } finally {
    for (const key of keys) {
      if (originals[key] === undefined) delete process.env[key];
      else process.env[key] = originals[key];
    }
  }
});
