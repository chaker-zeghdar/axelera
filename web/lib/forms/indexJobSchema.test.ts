import { describe, expect, it } from "vitest";
import { workerBodies } from "@/lib/worker/contract";
import { fr } from "@/messages/fr";
import {
  emptyIndexJobValues,
  indexJobSchema,
  splitList,
  type IndexJobFormValues,
} from "./indexJobSchema";

const v = fr.admin.jobs.validation;
const schema = indexJobSchema(v);
const errorFor = (values: Partial<IndexJobFormValues>, field: string) =>
  schema
    .safeParse({ ...emptyIndexJobValues, ...values })
    .error?.issues.find((i) => i.path.join(".") === field)?.message;

describe("splitList", () => {
  it("splits on commas (Latin or Arabic) and new lines, trims, strips #/@, drops duplicates", () => {
    expect(splitList(" mixeur, blender\nmixeur ،خلاط ")).toEqual(["mixeur", "blender", "خلاط"]);
    expect(splitList("#tiktokdz, # astuce", "#")).toEqual(["tiktokdz", "astuce"]);
    expect(splitList("@shop.dz", "@")).toEqual(["shop.dz"]);
    expect(splitList(" , \n")).toEqual([]);
  });
});

describe("indexJobSchema", () => {
  it("builds a TikTok body the worker contract accepts (no country)", () => {
    const body = schema.parse({
      ...emptyIndexJobValues,
      keywords: "blender",
      hashtags: "#cuisine",
      per_source: "80",
    });
    expect(body).toEqual({
      source: "tiktok",
      keywords: ["blender"],
      hashtags: ["cuisine"],
      profiles: [],
      country: null,
      per_source: 80,
    });
    expect(workerBodies["index-jobs"].safeParse(body).success).toBe(true);
  });

  it("drops TikTok-only fields for Meta and upper-cases the country", () => {
    const body = schema.parse({
      ...emptyIndexJobValues,
      source: "meta",
      keywords: "montre",
      hashtags: "ignored",
      country: "fr",
    });
    expect(body).toMatchObject({ source: "meta", hashtags: [], profiles: [], country: "FR" });
    expect(workerBodies["index-jobs"].safeParse(body).success).toBe(true);
  });

  it("needs something to search and checks the limits", () => {
    expect(errorFor({}, "keywords")).toBe(v.termsRequired);
    expect(errorFor({ source: "meta" }, "keywords")).toBe(v.keywordsRequired);
    expect(errorFor({ source: "meta", keywords: "x", country: "DZA" }, "country")).toBe(v.country);
    expect(errorFor({ keywords: "x", per_source: "501" }, "per_source")).toBe(v.perSource);
    expect(errorFor({ keywords: "x", per_source: "0" }, "per_source")).toBe(v.perSource);
    const many = Array.from({ length: 21 }, (_, i) => `k${i}`).join(",");
    expect(errorFor({ keywords: many }, "keywords")).toBe(v.tooMany(20));
  });
});
