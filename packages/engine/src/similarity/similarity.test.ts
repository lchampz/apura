import { describe, expect, it } from "vitest";

import {
  SIMILARITY_THRESHOLD,
  belowThreshold,
  buildClaim,
  similarity,
  tfidfSimilarity,
  tokensOverlap,
} from "./index.js";

describe("tfidfSimilarity", () => {
  it("returns 1 for identical text", () => {
    const text = "dispensa de licitação contrato cnpj 14.813.501/0001-00";
    expect(tfidfSimilarity(text, text)).toBe(1.0);
  });

  it("returns low score for unrelated text", () => {
    const score = tfidfSimilarity("nomeação portaria prefeito", "dispensa licitação contrato");
    expect(score).toBeLessThan(SIMILARITY_THRESHOLD);
  });
});

describe("buildClaim", () => {
  it("includes tipo and CNPJ", () => {
    const claim = buildClaim({
      tipo: "dispensa_licitacao",
      contratado_cnpj: "14.813.501/0001-00",
      fundamento: "Art. 75 II",
    });
    expect(claim).toContain("dispensa");
    expect(claim).toContain("14.813.501");
  });
});

describe("belowThreshold", () => {
  it("classifies scores", () => {
    expect(belowThreshold(0.1)).toBe(true);
    expect(belowThreshold(0.9)).toBe(false);
  });
});

describe("similarity", () => {
  it("scores overlapping procurement text", () => {
    const score = similarity(
      "dispensa licitação contrato aditivo",
      "termo aditivo dispensa licitação contrato",
    );
    expect(score).toBeGreaterThan(0.3);
  });
});

describe("tokensOverlap", () => {
  it("detects shared tokens", () => {
    expect(tokensOverlap("dispensa contrato", "contrato aditivo")).toBe(true);
    expect(tokensOverlap("nomeação", "dispensa")).toBe(false);
  });
});
