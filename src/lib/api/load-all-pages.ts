import type { PageResult } from "./types";

export async function loadAllPages<T>(load: (page: number) => Promise<PageResult<T>>): Promise<T[]> {
  const first = await load(1);
  const items = [...first.items];

  for (let page = 2; items.length < first.total; page += 1) {
    const next = await load(page);
    if (next.items.length === 0) throw new Error("Seznama ni bilo mogoče naložiti v celoti.");
    items.push(...next.items);
  }

  return items;
}
