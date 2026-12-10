import { describe, expect, it } from "vitest";
import { parseSeen, scoreChange, seenKey } from "./watchSeen";

describe("watchSeen", () => {
  it("keys by product and wilaya", () => {
    expect(seenKey("p", 16)).toBe("p:16");
    expect(seenKey("p", null)).toBe("p:all");
  });

  it("keeps only finite numbers from stored JSON", () => {
    expect(parseSeen('{"a:16":71,"b:all":"x","c:1":null}')).toEqual({ "a:16": 71 });
    expect(parseSeen("not json")).toEqual({});
    expect(parseSeen("[1,2]")).toEqual({});
    expect(parseSeen(null)).toEqual({});
  });

  it("gives a whole-point change, or null without a baseline or score", () => {
    expect(scoreChange(68, 79)).toBe(11);
    expect(scoreChange(66.4, 56.2)).toBe(-10);
    expect(scoreChange(70, 70)).toBe(0);
    expect(scoreChange(undefined, 70)).toBeNull();
    expect(scoreChange(70, null)).toBeNull();
  });
});
