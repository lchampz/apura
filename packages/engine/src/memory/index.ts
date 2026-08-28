import { mkdir, readFile, writeFile } from "node:fs/promises";

import { getMemoriaDir } from "../paths.js";
import type { Act, Memory } from "../types/index.js";

const EMPTY_SCHEMA = {
  false_positive_patterns: [] as Memory["false_positive_patterns"],
  layout_hints: [] as string[],
  corrected_types: [] as Memory["corrected_types"],
};

const RE_DOM_YEAR = /(?:DOM|Di[aá]rio).*?Ano\s+(\d{4})/gi;
const RE_ORDINANCE_YEAR = /portaria\s+n\.?\s*\d+\/\s*(\d{4})/gi;

function memoryPath(territoryId: string, memoriaDir = getMemoriaDir()): string {
  return `${memoriaDir}/${territoryId}.json`;
}

function normalizeMemory(data: Record<string, unknown>, territoryId: string): Memory {
  return {
    territory_id: territoryId,
    false_positive_patterns: [
      ...((data.false_positive_patterns as Memory["false_positive_patterns"] | undefined) ??
        (data.falsos_positivos as Memory["false_positive_patterns"] | undefined) ??
        []),
    ],
    layout_hints: [
      ...((data.layout_hints as string[] | undefined) ??
        (data.peculiaridades as string[] | undefined) ??
        []),
    ],
    corrected_types: [...((data.corrected_types as Memory["corrected_types"] | undefined) ?? [])],
  };
}

export async function loadMemory(territoryId: string): Promise<Memory> {
  const path = memoryPath(territoryId);
  try {
    const raw = JSON.parse(await readFile(path, "utf-8")) as Record<string, unknown>;
    return normalizeMemory(raw, territoryId);
  } catch {
    return { territory_id: territoryId, ...EMPTY_SCHEMA };
  }
}

export async function saveMemory(territoryId: string, data: Partial<Memory>): Promise<void> {
  const dir = getMemoriaDir();
  await mkdir(dir, { recursive: true });
  const payload = normalizeMemory({ ...data, territory_id: territoryId }, territoryId);
  await writeFile(memoryPath(territoryId, dir), JSON.stringify(payload, null, 2), "utf-8");
}

function actText(act: Act): string {
  return [act.evidencia_trecho ?? act.evidencia ?? "", act.fundamento ?? ""]
    .filter(Boolean)
    .join(" ");
}

function parseGazetteYear(gazetteDate: string | null | undefined): number | null {
  if (!gazetteDate) {
    return null;
  }
  const parsed = new Date(`${gazetteDate}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getFullYear();
}

function matchPattern(pattern: string, text: string): boolean {
  if (!pattern || !text) {
    return false;
  }
  let normalizedPattern = pattern;
  let flags = "s";
  if (normalizedPattern.startsWith("(?i)")) {
    normalizedPattern = normalizedPattern.slice(4);
    flags = "is";
  }
  try {
    return new RegExp(normalizedPattern, flags).test(text);
  } catch {
    return text.toLowerCase().includes(pattern.toLowerCase());
  }
}

export { matchPattern };

function isGenericRepublication(text: string, gazetteYear: number | null): boolean {
  if (gazetteYear === null) {
    return false;
  }
  for (const regex of [RE_DOM_YEAR, RE_ORDINANCE_YEAR]) {
    for (const match of text.matchAll(regex)) {
      if (match[1] && Number(match[1]) < gazetteYear) {
        return true;
      }
    }
  }
  return false;
}

function normalizePattern(entry: string | Memory["false_positive_patterns"][number]): {
  pattern: string;
  reason: string;
  kind: string | null;
} {
  if (typeof entry === "string") {
    return { pattern: entry, reason: entry, kind: null };
  }
  const pattern = entry.pattern ?? entry.regex ?? "";
  const reason = entry.reason ?? pattern ?? entry.kind ?? "fp_memoria";
  return { pattern, reason, kind: entry.kind ?? null };
}

export function applyTypeCorrections(act: Act, memory: Memory): Act {
  const text = actText(act);
  for (const correction of memory.corrected_types) {
    const trigger = correction.when_pattern;
    if (trigger && matchPattern(trigger, text)) {
      return {
        ...act,
        tipo: correction.tipo,
        tipo_corrigido_memoria: true,
      };
    }
  }
  return act;
}

export function isFalsePositive(
  act: Act,
  memory: Memory,
  context: { gazetteDate?: string | null; dataDiario?: string | null } = {},
): { suppress: boolean; reason: string | null } {
  const text = actText(act);
  const gazetteYear = parseGazetteYear(context.dataDiario ?? context.gazetteDate);

  for (const entry of memory.false_positive_patterns) {
    const { pattern, reason, kind } = normalizePattern(entry);
    if (kind === "republicacao_ano_anterior") {
      if (isGenericRepublication(text, gazetteYear)) {
        return { suppress: true, reason };
      }
      continue;
    }
    if (pattern && matchPattern(pattern, text)) {
      return { suppress: true, reason };
    }
  }

  return { suppress: false, reason: null };
}

export async function filterActs(
  acts: Act[],
  territoryId: string,
  context: { gazetteDate?: string | null; dataDiario?: string | null; log?: boolean } = {},
): Promise<{ kept: Act[]; suppressed: Act[] }> {
  const memory = await loadMemory(territoryId);
  const kept: Act[] = [];
  const suppressed: Act[] = [];
  const fpContext = {
    gazetteDate: context.dataDiario ?? context.gazetteDate,
    dataDiario: context.dataDiario ?? context.gazetteDate,
  };

  for (let act of acts) {
    act = applyTypeCorrections(act, memory);
    const { suppress, reason } = isFalsePositive(act, memory, fpContext);
    if (suppress) {
      suppressed.push({
        ...act,
        suprimido_memoria: true,
        motivo_memoria: reason ?? undefined,
      });
      if (context.log !== false) {
        const evidence = (act.evidencia_trecho ?? "").slice(0, 80);
        console.info(
          `memoria[${territoryId}] suprimiu ato tipo=${act.tipo} motivo=${reason} evidencia=${evidence}`,
        );
      }
    } else {
      kept.push(act);
    }
  }

  return { kept, suppressed };
}
