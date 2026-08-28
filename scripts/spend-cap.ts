export const INPUT_COST_PER_M = 5;
export const OUTPUT_COST_PER_M = 25;

export function tokensToUsd(input: number, output: number): number {
  return (
    (input / 1_000_000) * INPUT_COST_PER_M + (output / 1_000_000) * OUTPUT_COST_PER_M
  );
}

export function parseMaxSpendUsd(): number {
  const raw = process.env.APURA_MAX_SPEND_USD;
  const v = raw ? Number.parseFloat(raw) : 18;
  return Number.isFinite(v) && v > 0 ? v : 18;
}

/** Estimativa conservadora: ~1 token/3.5 chars de input + output fixo. */
export function estimateCost(promptChars: number, outputTokens = 4000): number {
  const estInput = Math.ceil(promptChars / 3.5);
  return tokensToUsd(estInput, outputTokens);
}

export class SpendCap {
  accumulatedUsd: number;
  readonly maxUsd: number;
  capReached = false;
  private apiCalls = 0;
  private lock: Promise<void> = Promise.resolve();

  constructor(maxUsd?: number, seedUsd = 0) {
    this.maxUsd = maxUsd ?? parseMaxSpendUsd();
    this.accumulatedUsd = seedUsd;
  }

  private async withLock<T>(fn: () => T | Promise<T>): Promise<T> {
    let release!: () => void;
    const prev = this.lock;
    this.lock = new Promise((r) => {
      release = r;
    });
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  async checkBeforeCall(estimateUsd: number): Promise<boolean> {
    return this.withLock(() => {
      if (this.capReached) return false;
      if (this.accumulatedUsd + estimateUsd > this.maxUsd) {
        this.capReached = true;
        console.warn(
          `⚠ Teto de gasto: $${this.accumulatedUsd.toFixed(4)} + $${estimateUsd.toFixed(4)} estimado > $${this.maxUsd.toFixed(2)}`,
        );
        return false;
      }
      return true;
    });
  }

  recordUsage(inputTokens: number, outputTokens: number): void {
    this.accumulatedUsd += tokensToUsd(inputTokens, outputTokens);
    this.apiCalls++;
    if (this.apiCalls % 10 === 0) {
      console.log(
        `[spend] acumulado: $${this.accumulatedUsd.toFixed(4)} / teto $${this.maxUsd.toFixed(2)}`,
      );
    }
  }
}
