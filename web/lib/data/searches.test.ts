import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { demoDb, resetDemoDb, setDemoLatency } from "@/lib/demo/store";
import { getIndexedFrameCount, getSearchResults, sortResults } from "./searches";
import { resumeDemoSearch, startSearch } from "./worker";

beforeAll(() => {
  setDemoLatency(0, 0);
  resetDemoDb();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("sortResults", () => {
  it("sorts by score, best first", async () => {
    const results = await getSearchResults(100);
    const scores = sortResults(results, "score").map((r) => r.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("puts TikTok by plays first, Meta ads after, when sorting by plays", async () => {
    const sorted = sortResults(await getSearchResults(100), "plays");
    const firstMeta = sorted.findIndex((r) => r.creative.source === "meta");
    const tiktok = sorted.filter((r) => r.creative.source === "tiktok");
    expect(firstMeta === -1 || sorted.slice(firstMeta).every((r) => r.creative.source === "meta")).toBe(true);
    const plays = tiktok.map((r) => r.creative.plays);
    expect(plays).toEqual([...plays].sort((a, b) => b - a));
  });

  it("puts Meta ads by days running first when sorting by days", async () => {
    const sorted = sortResults(await getSearchResults(100), "days_running");
    const meta = sorted.filter((r) => r.creative.meta?.days_running != null);
    expect(sorted.slice(0, meta.length)).toEqual(meta);
  });
});

describe("getIndexedFrameCount", () => {
  it("counts all frames, or only one source's", async () => {
    const all = await getIndexedFrameCount("all");
    const tiktok = await getIndexedFrameCount("tiktok");
    const meta = await getIndexedFrameCount("meta");
    expect(all).toBe(demoDb().frames.length);
    expect(tiktok + meta).toBe(all);
    expect(tiktok).toBeGreaterThan(0);
  });
});

describe("resumeDemoSearch", () => {
  it("finishes a started search left queued by a reload", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", async () => Response.json({ status: "queued" }));
    const db = demoDb();
    db.searches.push({ ...db.searches[0], id: 999, status: "queued", product_id: null });
    await startSearch(999); // the demo worker accepts it; the tab remembers it started
    vi.advanceTimersByTime(3000);
    // A reload loses the timers: pretend the row is still queued, then resume.
    const row = demoDb().searches.find((s) => s.id === 999);
    if (row) row.status = "queued";
    resumeDemoSearch(999);
    vi.advanceTimersByTime(3000);
    const search = demoDb().searches.find((s) => s.id === 999);
    expect(search?.status).toBe("done");
    expect(demoDb().search_results.some((r) => r.search_id === 999)).toBe(true);
  });

  it("leaves a search whose start failed queued", () => {
    vi.useFakeTimers();
    const db = demoDb();
    db.searches.push({ ...db.searches[0], id: 998, status: "queued" });
    resumeDemoSearch(998);
    vi.advanceTimersByTime(3000);
    expect(demoDb().searches.find((s) => s.id === 998)?.status).toBe("queued");
  });
});
