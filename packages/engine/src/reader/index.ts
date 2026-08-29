import { readFile } from "node:fs/promises";
import { join } from "node:path";

import pdfParse from "pdf-parse";

import type { Block } from "../types/index.js";

const RE_CODE = /Código [Ii]dentificador:\s*([A-F0-9]{8})/i;
const MIN_BLOCK_CHARS = 40;
const WINDOW_SIZE = 4000;
const WINDOW_OVERLAP = 200;

export type SegmentStrategy =
  | "codigo_identificador"
  | "cabecalho_ato"
  | "numeracao_ato"
  | "titulo_maiusculo"
  | "janela_sobreposta"
  | "documento_inteiro";

const END_MARKER = /^Código [Ii]dentificador:/m;

const ACT_TYPES =
  "PORTARIA|DECRETO|LEI|RESOLU[ÇC][ÃA]O|EDITAL|EXTRATO|ATA|TERMO|AVISO|ERRATA|ORDEM\\s+DE\\s+SERVI[ÇC]O|INSTRU[ÇC][ÃA]O\\s+NORMATIVA";

const RE_ACT_HEADER = new RegExp(
  `(?=^\\s*(?:${ACT_TYPES})\\s+(?:N[°ºo.]?\\s*)?\\d+)`,
  "gim",
);

const RE_ACT_NUMBER = /^\s*(?:PORTARIA|DECRETO|LEI|RESOLU[ÇC][ÃA]O)\s*N?[°ºo.]?\s*\d+/im;

const RE_UPPER_TITLE = /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇÜ0-9\s\-–—.,º°'"()/]{13,}$/;

export function normalizeBlock(text: string): string {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  return lines.join("\n");
}

function extractCode(block: string): string | null {
  const match = block.match(RE_CODE);
  return match?.[1]?.toUpperCase() ?? null;
}

function isPlausibleBlockCount(count: number, textLength: number): boolean {
  return count > 3 || count >= Math.ceil(textLength / 8000);
}

function buildBlocks(parts: string[], strategy: SegmentStrategy): Block[] {
  const blocks: Block[] = [];
  let blockIndex = 0;
  for (const part of parts) {
    const block = normalizeBlock(part);
    if (block.length < MIN_BLOCK_CHARS) {
      continue;
    }
    blocks.push({
      indice: blockIndex,
      texto: block,
      codigo_identificador: extractCode(block),
      strategy,
    });
    blockIndex += 1;
  }
  return blocks;
}

function splitByLookahead(text: string, pattern: RegExp): string[] {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const globalPattern = new RegExp(pattern.source, flags);
  const positions: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = globalPattern.exec(text)) !== null) {
    positions.push(match.index);
    if (match.index === globalPattern.lastIndex) {
      globalPattern.lastIndex += 1;
    }
  }
  if (positions.length <= 1) {
    return [text];
  }
  const parts: string[] = [];
  for (let index = 0; index < positions.length; index += 1) {
    const start = positions[index]!;
    const end = index + 1 < positions.length ? positions[index + 1]! : text.length;
    parts.push(text.slice(start, end));
  }
  return parts;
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

function splitByCodigoIdentificador(text: string): string[] {
  return splitByMarker(text, END_MARKER);
}

function splitByActHeaders(text: string): string[] {
  return splitByLookahead(text, RE_ACT_HEADER);
}

function splitByActNumbering(text: string): string[] {
  const lines = text.split("\n");
  const positions: number[] = [];
  let offset = 0;
  for (const line of lines) {
    if (RE_ACT_NUMBER.test(line)) {
      positions.push(offset);
    }
    offset += line.length + 1;
  }
  if (positions.length <= 1) {
    return [text];
  }
  const parts: string[] = [];
  for (let index = 0; index < positions.length; index += 1) {
    const start = positions[index]!;
    const end = index + 1 < positions.length ? positions[index + 1]! : text.length;
    parts.push(text.slice(start, end));
  }
  return parts;
}

function splitByUppercaseTitles(text: string): string[] {
  const lines = text.split("\n");
  const positions: number[] = [];
  let offset = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!.trim();
    const lineStart = offset;

    if (line.length > 12 && line === line.toUpperCase() && RE_UPPER_TITLE.test(line)) {
      let nextIndex = index + 1;
      while (nextIndex < lines.length && !lines[nextIndex]!.trim()) {
        nextIndex += 1;
      }
      if (nextIndex < lines.length) {
        const nextLine = lines[nextIndex]!.trim();
        if (nextLine.length > 0 && nextLine !== nextLine.toUpperCase()) {
          positions.push(lineStart);
        }
      }
    }

    offset += lines[index]!.length + 1;
  }

  if (positions.length <= 1) {
    return [text];
  }

  const parts: string[] = [];
  for (let index = 0; index < positions.length; index += 1) {
    const start = positions[index]!;
    const end = index + 1 < positions.length ? positions[index + 1]! : text.length;
    parts.push(text.slice(start, end));
  }
  return parts;
}

function splitByWindow(text: string): string[] {
  if (text.length <= WINDOW_SIZE) {
    return [text];
  }
  const parts: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + WINDOW_SIZE, text.length);
    parts.push(text.slice(start, end));
    if (end >= text.length) {
      break;
    }
    start += WINDOW_SIZE - WINDOW_OVERLAP;
  }
  return parts.length > 1 ? parts : [text];
}

type CascadeStep = {
  strategy: SegmentStrategy;
  split: (text: string) => string[];
  accept?: (parts: string[], textLength: number) => boolean;
};

const CASCADE: CascadeStep[] = [
  {
    strategy: "codigo_identificador",
    split: splitByCodigoIdentificador,
    accept: (parts) => parts.length > 1,
  },
  { strategy: "cabecalho_ato", split: splitByActHeaders },
  { strategy: "numeracao_ato", split: splitByActNumbering },
  { strategy: "titulo_maiusculo", split: splitByUppercaseTitles },
  { strategy: "janela_sobreposta", split: splitByWindow },
];

/** Split gazette text into candidate act blocks. */
export function segment(text: string): Block[] {
  if (!text.trim()) {
    return [];
  }

  for (const step of CASCADE) {
    const parts = step.split(text);
    const blocks = buildBlocks(parts, step.strategy);
    const accepted = step.accept
      ? step.accept(parts, text.length)
      : isPlausibleBlockCount(blocks.length, text.length);
    if (accepted && blocks.length > 0) {
      return blocks;
    }
  }

  const block = normalizeBlock(text);
  if (block.length >= MIN_BLOCK_CHARS) {
    return [
      {
        indice: 0,
        texto: block,
        codigo_identificador: extractCode(block),
        strategy: "documento_inteiro",
      },
    ];
  }

  return [];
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
