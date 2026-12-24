import { describe, expect, it } from "vitest";
import { createSuggestionLimiter } from "@/server/ai/rate-limit";

describe("omejitev LLM zahtev", () => {
  it("dovoli pet zahtev na minuto na uporabnika in nato spet odpre okno", () => {
    const limiter = createSuggestionLimiter();
    for (let attempt = 0; attempt < 5; attempt++) expect(limiter.allow("tech-1", attempt)).toBe(true);
    expect(limiter.allow("tech-1", 5)).toBe(false);
    expect(limiter.allow("tech-2", 5)).toBe(true);
    expect(limiter.allow("tech-1", 60_000)).toBe(true);
  });
});
