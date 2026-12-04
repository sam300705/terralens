import { expect, test } from "@playwright/test";
import { sentinelHub, type SentinelRequest } from "../server/sentinel";

const request: SentinelRequest = {
  bbox: [92.65, 26.5, 92.9, 26.75],
  from: "2024-07-01T00:00:00Z",
  to: "2024-07-05T00:00:00Z",
};
const png = () => new Response(Uint8Array.of(137, 80, 78, 71), { headers: { "Content-Type": "image/png" } });
const identity = (url: Parameters<typeof fetch>[0]) => String(url).startsWith("https://identity.dataspace.copernicus.eu/");

test("coalesces OAuth refreshes and reuses a token only before expiry", async () => {
  let time = 0;
  let identities = 0;
  const used: Array<string | null> = [];
  const provider = sentinelHub("fake-id", "fake-secret", {
    now: () => time,
    fetcher: async (url, init) => {
      if (identity(url)) {
        const n = ++identities;
        await Promise.resolve();
        return Response.json({ access_token: `fake-${n}`, expires_in: 60 });
      }
      used.push(new Headers(init?.headers).get("Authorization"));
      return png();
    },
  });
  await Promise.all([provider.render(request), provider.render(request)]);
  time = 20_000;
  await provider.render(request);
  time = 60_000;
  await provider.render(request);
  expect(identities).toBe(2);
  expect(used).toEqual(["Bearer fake-1", "Bearer fake-1", "Bearer fake-1", "Bearer fake-2"]);
});

test("refreshes once on upstream 401 and rejects a second 401", async () => {
  let identities = 0;
  const used: Array<string | null> = [];
  const provider = sentinelHub("fake-id", "fake-secret", {
    fetcher: async (url, init) => {
      if (identity(url)) return Response.json({ access_token: `fake-${++identities}`, expires_in: 60 });
      used.push(new Headers(init?.headers).get("Authorization"));
      return new Response(null, { status: 401 });
    },
  });
  await expect(provider.render(request)).rejects.toThrow("Sentinel imagery HTTP 401");
  expect(identities).toBe(2);
  expect(used).toEqual(["Bearer fake-1", "Bearer fake-2"]);
});

test("does not cache malformed lifetimes or retry upstream rate limits", async () => {
  let identities = 0;
  let renders = 0;
  const provider = sentinelHub("fake-id", "fake-secret", {
    fetcher: async (url) => {
      if (identity(url)) return Response.json({ access_token: `fake-${++identities}`, expires_in: "unknown" });
      if (++renders === 1) return new Response(null, { status: 429 });
      return png();
    },
  });
  await expect(provider.render(request)).rejects.toThrow("Sentinel imagery HTTP 429");
  expect(renders).toBe(1);
  await provider.render(request);
  expect(identities).toBe(2);
});

test("failed token request does not poison future requests", async () => {
  let identities = 0;
  const provider = sentinelHub("fake-id", "fake-secret", {
    fetcher: async (url) => {
      if (!identity(url)) return png();
      if (++identities === 1) return new Response(null, { status: 503 });
      return Response.json({ access_token: "fake-ok", expires_in: 60 });
    },
  });
  await expect(provider.render(request)).rejects.toThrow("Sentinel identity HTTP 503");
  expect((await provider.render(request)).type).toBe("image/png");
  expect(identities).toBe(2);
});
