import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { getCasesDir } from "../paths.js";
import { normalizeBlock, readCase, readCaseFile, segment, segmentText } from "./index.js";

describe("segment", () => {
  it("returns empty for blank input", () => {
    expect(segment("")).toEqual([]);
    expect(segment("   ")).toEqual([]);
  });

  it("segments Batalha 2024-03-05", async () => {
    const text = await readFile(join(getCasesDir(), "2700706_2024-03-05.txt"), "utf-8");
    const blocks = segment(text);
    expect(blocks.length).toBeGreaterThanOrEqual(1);
    expect(blocks.some((block) => block.texto.toLowerCase().includes("inexigibilidade"))).toBe(true);
  });

  it("segments Batalha 2024-03-11 with identifier codes", async () => {
    const text = await readFile(join(getCasesDir(), "2700706_2024-03-11.txt"), "utf-8");
    const blocks = segment(text);
    expect(blocks.length).toBeGreaterThanOrEqual(3);
    expect(blocks.every((block) => "codigo_identificador" in block)).toBe(true);
  });

  it("reads case txt file", async () => {
    const text = await readCaseFile(join(getCasesDir(), "2700706_2024-02-29.txt"));
    expect(text.length).toBeGreaterThan(100);
  });

  it("segments Caxias with lowercase code", async () => {
    const text = await readFile(join(getCasesDir(), "2103000_2022-01-31.txt"), "utf-8");
    const blocks = segment(text);
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    expect(blocks.some((block) => block.texto.toLowerCase().includes("crédito adicional"))).toBe(
      true,
    );
  });

  it("segments dense Teresina gazette", async () => {
    const text = await readFile(join(getCasesDir(), "2211001_2021-05-05.txt"), "utf-8");
    const blocks = segment(text);
    expect(blocks.length).toBeGreaterThanOrEqual(8);
    expect(
      blocks.some((block) =>
        block.texto.toLowerCase().includes("extrato do contrato nº 005/2021"),
      ),
    ).toBe(true);
  });

  it("normalizes block whitespace", () => {
    expect(normalizeBlock("  linha 1  \n\n  linha 2  ")).toBe("linha 1\nlinha 2");
  });

  it("golden PDF 2700706_2024-02-29 extracts and segments", async () => {
    const pdfPath = join(getCasesDir(), "2700706_2024-02-29.pdf");
    const txtPath = join(getCasesDir(), "2700706_2024-02-29.txt");
    const pdfText = await readCase(pdfPath);
    const txtText = await readFile(txtPath, "utf-8");
    expect(pdfText.length).toBeGreaterThan(1000);
    expect(segment(pdfText).length).toBeGreaterThanOrEqual(1);
    expect(segment(txtText).length).toBeGreaterThanOrEqual(1);
  });
});
