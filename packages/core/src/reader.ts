import type { Act } from "./types/index.js";

/** Gazette text segmentation — Phase 1 stub (LLM wiring in Phase 2). */
export function segmentText(text: string): Array<{ indice: number; texto: string }> {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 40);

  if (paragraphs.length === 0 && text.trim()) {
    return [{ indice: 0, texto: text.trim() }];
  }

  return paragraphs.map((paragraph, indice) => ({ indice, texto: paragraph }));
}

export async function readCaseFile(filePath: string): Promise<string> {
  const { readFile } = await import("node:fs/promises");
  return readFile(filePath, "utf-8");
}
