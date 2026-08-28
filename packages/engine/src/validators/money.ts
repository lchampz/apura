/** Validate a positive monetary value. */
export function validateMonetaryValue(value: string | number): boolean {
  try {
    let amount: number;
    if (typeof value === "string") {
      const cleaned = value
        .trim()
        .replace(/R\$/g, "")
        .replace(/\./g, "")
        .replace(",", ".")
        .trim();
      amount = Number(cleaned);
    } else {
      amount = value;
    }
    if (Number.isNaN(amount)) {
      return false;
    }
    return amount >= 0;
  } catch {
    return false;
  }
}
