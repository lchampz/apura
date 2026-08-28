import { describe, expect, it } from "vitest";

import {
  datesCoherent,
  extractCnpjs,
  formatCnpj,
  validateCnpj,
  validateDate,
  validateMonetaryValue,
} from "./index.js";

describe("validateCnpj", () => {
  it("accepts a valid formatted CNPJ", () => {
    expect(validateCnpj("11.444.777/0001-61")).toBe(true);
    expect(formatCnpj("11444777000161")).toBe("11.444.777/0001-61");
  });

  it("rejects invalid CNPJs", () => {
    expect(validateCnpj("11.444.777/0001-00")).toBe(false);
    expect(validateCnpj("123")).toBe(false);
    expect(formatCnpj("00000000000000")).toBeNull();
  });
});

describe("validateDate", () => {
  it("accepts common gazette date formats", () => {
    expect(validateDate("28/08/2026")).toBe(true);
    expect(validateDate("2026-08-28")).toBe(true);
    expect(validateDate("32/13/2026")).toBe(false);
  });
});

describe("validateMonetaryValue", () => {
  it("accepts BRL strings and numbers", () => {
    expect(validateMonetaryValue("R$ 1.234,56")).toBe(true);
    expect(validateMonetaryValue(100.5)).toBe(true);
    expect(validateMonetaryValue("abc")).toBe(false);
  });
});

describe("datesCoherent", () => {
  it("checks date ranges", () => {
    expect(datesCoherent("01/01/2024", "31/12/2024")).toBe(true);
    expect(datesCoherent("31/12/2024", "01/01/2024")).toBe(false);
  });
});

describe("extractCnpjs", () => {
  it("deduplicates CNPJs in text", () => {
    const text =
      "Contrato com EMPRESA X, CNPJ 11.444.777/0001-61 e outro 11.444.777/0001-61";
    expect(extractCnpjs(text)).toEqual(["11.444.777/0001-61"]);
  });
});
