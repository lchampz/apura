import type { Act } from "../types/index.js";

/** Frozen train split — see data/gabarito/HOLDOUT.md */
export const TRAIN_CASES = new Set([
  "2700706_2024-02-29",
  "2700706_2024-03-05",
  "2700706_2024-03-11",
  "2100105_2023-07-11",
  "2100303_2022-07-08",
]);

export const FIELD_ACCURACY_KEYS = ["tipo", "contratado_cnpj", "fundamento"] as const;

export function normalizeText(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function actKey(act: Act, index: number): string {
  if (act.id) {
    return String(act.id);
  }
  const evidence = act.evidencia_trecho ?? act.evidencia ?? "";
  if (evidence) {
    return normalizeText(evidence).slice(0, 80);
  }
  return `ato-${String(index).padStart(3, "0")}`;
}

export function relevantActs(acts: Act[]): Act[] {
  return acts.filter(
    (act) =>
      act.relevante !== false &&
      Boolean(act.tipo || act.evidencia_trecho || act.evidencia),
  );
}

function normalizeCnpj(cnpj: string | null | undefined): string {
  if (!cnpj) {
    return "";
  }
  return cnpj.replace(/\D/g, "");
}

export function actsMatch(expected: Act, obtained: Act): boolean {
  const expectedEvidence = normalizeText(expected.evidencia_trecho ?? expected.evidencia);
  const obtainedEvidence = normalizeText(obtained.evidencia_trecho ?? obtained.evidencia);
  if (
    expectedEvidence &&
    obtainedEvidence &&
    (obtainedEvidence.includes(expectedEvidence.slice(0, 60)) ||
      expectedEvidence.includes(obtainedEvidence.slice(0, 60)))
  ) {
    return true;
  }

  const expectedCnpj = normalizeCnpj(expected.contratado_cnpj);
  const obtainedCnpj = normalizeCnpj(obtained.contratado_cnpj);
  return Boolean(expectedCnpj && obtainedCnpj && expectedCnpj === obtainedCnpj);
}

export function pairActs(expected: Act[], obtained: Act[]): Array<[Act, Act]> {
  const pairs: Array<[Act, Act]> = [];
  const used = new Set<number>();

  for (const expectedAct of expected) {
    for (let index = 0; index < obtained.length; index += 1) {
      if (used.has(index)) {
        continue;
      }
      if (actsMatch(expectedAct, obtained[index]!)) {
        pairs.push([expectedAct, obtained[index]!]);
        used.add(index);
        break;
      }
    }
  }

  return pairs;
}

export function calculateF1(expectedKeys: Set<string>, obtainedKeys: Set<string>): number {
  if (expectedKeys.size === 0 && obtainedKeys.size === 0) {
    return 1.0;
  }
  if (expectedKeys.size === 0 || obtainedKeys.size === 0) {
    return 0.0;
  }

  let truePositives = 0;
  const obtainedList = [...obtainedKeys];
  for (const expected of expectedKeys) {
    for (const obtained of obtainedList) {
      if (
        expected === obtained ||
        expected.slice(0, 40).includes(obtained) ||
        obtained.slice(0, 40).includes(expected)
      ) {
        truePositives += 1;
        break;
      }
    }
  }

  const precision = truePositives / obtainedKeys.size;
  const recall = truePositives / expectedKeys.size;
  if (precision + recall === 0) {
    return 0.0;
  }
  return (2 * precision * recall) / (precision + recall);
}

export function calculateF1Acts(expected: Act[], obtained: Act[]): number {
  if (expected.length === 0 && obtained.length === 0) {
    return 1.0;
  }
  if (expected.length === 0 || obtained.length === 0) {
    return 0.0;
  }

  let truePositives = 0;
  const used = new Set<number>();
  for (const expectedAct of expected) {
    for (let index = 0; index < obtained.length; index += 1) {
      if (used.has(index)) {
        continue;
      }
      if (actsMatch(expectedAct, obtained[index]!)) {
        truePositives += 1;
        used.add(index);
        break;
      }
    }
  }

  const precision = truePositives / obtained.length;
  const recall = truePositives / expected.length;
  if (precision + recall === 0) {
    return 0.0;
  }
  return (2 * precision * recall) / (precision + recall);
}

export function calculateFieldAccuracy(
  gabarito: { atos: Act[] },
  output: { atos: Act[] },
): number | null {
  const expectedList = relevantActs(gabarito.atos);
  const obtainedList = output.atos;
  const pairs = pairActs(expectedList, obtainedList);
  if (pairs.length === 0) {
    return null;
  }

  let correct = 0;
  let total = 0;
  for (const [expected, obtained] of pairs) {
    for (const field of FIELD_ACCURACY_KEYS) {
      total += 1;
      const expectedValue = expected[field];
      const obtainedValue = obtained[field];

      if (field === "contratado_cnpj") {
        if (
          normalizeCnpj(String(expectedValue ?? "")) === normalizeCnpj(String(obtainedValue ?? ""))
        ) {
          correct += 1;
        }
      } else if (field === "fundamento") {
        const normalizedExpected = normalizeText(String(expectedValue ?? ""));
        const normalizedObtained = normalizeText(String(obtainedValue ?? ""));
        if (
          (normalizedExpected &&
            normalizedObtained &&
            (normalizedObtained.includes(normalizedExpected.slice(0, 30)) ||
              normalizedExpected.includes(normalizedObtained.slice(0, 30)))) ||
          (!normalizedExpected && !normalizedObtained)
        ) {
          correct += 1;
        }
      } else if (
        normalizeText(String(expectedValue ?? "")) === normalizeText(String(obtainedValue ?? ""))
      ) {
        correct += 1;
      }
    }
  }

  return total > 0 ? correct / total : null;
}
