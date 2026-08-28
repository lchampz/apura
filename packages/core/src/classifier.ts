import type { Act } from "./types/index.js";

/** Act classification — Phase 1 stub. */
export function classifyBlock(
  block: { texto: string },
  _context: { gazetteDate: string },
): Act {
  const lower = block.texto.toLowerCase();
  const relevant =
    /dispensa|inexigibilidade|licita|contrato|convenio|nomea|exonera|aposentadoria/.test(lower);

  return {
    tipo: relevant ? "outro" : "irrelevante",
    relevante: relevant,
    evidencia_trecho: block.texto.slice(0, 400),
    confianca: 0.5,
  };
}
