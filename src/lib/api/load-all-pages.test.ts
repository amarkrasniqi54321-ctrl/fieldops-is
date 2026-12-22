import { describe, expect, it } from "vitest";
import { loadAllPages } from "./load-all-pages";

describe("loadAllPages", () => {
  it("loads records beyond the first API page", async () => {
    const records = Array.from({ length: 205 }, (_, index) => index);
    const loadedPages: number[] = [];

    const result = await loadAllPages(async (page) => {
      loadedPages.push(page);
      return {
        items: records.slice((page - 1) * 100, page * 100),
        total: records.length,
        page,
        pageSize: 100,
      };
    });

    expect(result).toEqual(records);
    expect(loadedPages).toEqual([1, 2, 3]);
  });
});
