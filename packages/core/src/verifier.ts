import type { Act } from "./types/index.js";

/** Literal evidence verification — Phase 1 stub. */
export function verifyAct(act: Act, _sourceText: string): Act {
  const evidence = act.evidencia_trecho ?? "";
  const verified = evidence.length > 20;
  return {
    ...act,
    verificado: verified,
    em_apuracao: !verified,
    similaridade_score: verified ? 0.8 : 0.3,
  };
}
