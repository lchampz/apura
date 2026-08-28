import { readFile } from "node:fs/promises";
import { join } from "node:path";

import pdfParse from "pdf-parse";

import type { Block } from "../types/index.js";

const END_MARKER = /^Código [Ii]dentificador:/m;
const RE_CODE = /Código [Ii]dentificador:\s*([A-F0-9]{8})/i;
const RE_EXTRACT_MARKER =
  /(?=EXTRATO DO CONTRATO|EXTRATO DE PUBLICAÇÃO|EXTRATO DO \w+ ADITIVO|EXTRATO DE PUBLICAÇÃO DO)/m;
const RE_DOM_PAGE = /(?=^\d+\s*DOM\s+-\s+)/m;

export const DENSE_GAZETTE_CHARS = 8000;
const MIN_BLOCK_CHARS = 40;

export function normalizeBlock(text: string): string {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  return lines.join("\n");
}

function extractCode(block: string): string | null {
  const match = block.match(RE_CODE);
  return match?.[1]?.toUpperCase() ?? null;
}

function buildBlocks(parts: string[], baseIndex = 0): Block[] {
  const blocks: Block[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const block = normalizeBlock(parts[index]!);
    if (block.length < MIN_BLOCK_CHARS) {
      continue;
    }
    blocks.push({
      indice: baseIndex + index,
      texto: block,
      codigo_identificador: extractCode(block),
    });
  }
  return blocks;
}

function splitByMarker(text: string, marker: RegExp): string[] {
  const parts = text.split(marker);
  if (parts.length <= 1) {
    return parts;
  }

  const result: string[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index]!;
    if (!part.trim()) {
      continue;
    }
    if (index === 0) {
      result.push(part);
      continue;
    }
    const prefixMatch = part.match(marker);
    const prefix = prefixMatch?.[0] ?? "";
    result.push(prefix + part);
  }
  return result;
}

function subdivideLargeParts(parts: string[], threshold = 12_000): string[] {
  const result: string[] = [];
  for (const part of parts) {
    if (part.length <= threshold) {
      result.push(part);
      continue;
    }
    const sub = splitByMarker(part, RE_DOM_PAGE);
    if (sub.length > 1) {
      result.push(...sub);
    } else {
      result.push(part);
    }
  }
  return result;
}

function segmentDense(text: string): string[] {
  let parts = splitByMarker(text, RE_EXTRACT_MARKER);
  if (parts.length <= 1) {
    parts = [text];
  }
  parts = subdivideLargeParts(parts);
  return parts.length > 1 ? parts : [text];
}

/** Split gazette text into candidate act blocks. */
export function segment(text: string): Block[] {
  if (!text.trim()) {
    return [];
  }

  let parts = text.split(END_MARKER);
  let blocks = buildBlocks(parts);

  if (blocks.length <= 1 && text.length >= DENSE_GAZETTE_CHARS) {
    const denseParts = segmentDense(text);
    if (denseParts.length > 1) {
      blocks = buildBlocks(denseParts);
    }
  }

  if (blocks.length === 0) {
    const block = normalizeBlock(text);
    if (block.length >= MIN_BLOCK_CHARS) {
      blocks = [{ indice: 0, texto: block, codigo_identificador: null }];
    }
  }

  return blocks;
}

/** @deprecated Use segment() */
export const segmentText = segment;

export async function readCaseFile(filePath: string): Promise<string> {
  return readFile(filePath, "utf-8");
}

export async function readCasePdf(filePath: string): Promise<string> {
  const buffer = await readFile(filePath);
  const parsed = await pdfParse(buffer);
  return parsed.text;
}

async function exists(path: string): Promise<boolean> {
  try {
    await readFile(path);
    return true;
  } catch {
    return false;
  }
}

/** Read case content — pdf-parse first, then .txt fallback. */
export async function readCase(casePath: string): Promise<string> {
  const basePath = casePath.replace(/\.(txt|pdf)$/i, "");
  const pdfPath = casePath.toLowerCase().endsWith(".pdf") ? casePath : `${basePath}.pdf`;
  const txtPath = casePath.toLowerCase().endsWith(".txt") ? casePath : `${basePath}.txt`;

  if (await exists(pdfPath)) {
    try {
      const pdfText = await readCasePdf(pdfPath);
      if (pdfText.trim().length > 0) {
        return pdfText;
      }
    } catch {
      // fall through to txt
    }
  }

  if (await exists(txtPath)) {
    return readCaseFile(txtPath);
  }

  return "";
}

/** Read .txt directly (pipeline baseline parity with Python). */
export async function readCaseTxt(caseId: string, casesDir?: string): Promise<string> {
  const { getCasesDir } = await import("../paths.js");
  const dir = casesDir ?? getCasesDir();
  return readCaseFile(join(dir, `${caseId}.txt`));
}
