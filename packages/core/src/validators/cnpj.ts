/** Strip non-digit characters from a string. */
function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function calculateCheckDigit(base: string, weights: number[]): string {
  const sum = base
    .split("")
    .reduce((acc, digit, index) => acc + Number(digit) * weights[index]!, 0);
  const remainder = sum % 11;
  return remainder < 2 ? "0" : String(11 - remainder);
}

/** Validate a Brazilian CNPJ using check-digit algorithm. */
export function validateCnpj(cnpj: string): boolean {
  const numbers = digitsOnly(cnpj);
  if (numbers.length !== 14) {
    return false;
  }
  if (new Set(numbers).size === 1) {
    return false;
  }

  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calculateCheckDigit(numbers.slice(0, 12), weights1);
  const d2 = calculateCheckDigit(numbers.slice(0, 12) + d1, weights2);
  return numbers.slice(-2) === d1 + d2;
}

/** Format a valid CNPJ as XX.XXX.XXX/XXXX-XX, or null if invalid. */
export function formatCnpj(cnpj: string): string | null {
  const numbers = digitsOnly(cnpj);
  if (!validateCnpj(numbers)) {
    return null;
  }
  return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12)}`;
}

const CNPJ_PATTERN = /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g;

/** Extract and validate unique CNPJs from free text. */
export function extractCnpjs(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(CNPJ_PATTERN)) {
    const formatted = formatCnpj(match[0]);
    if (formatted && !found.includes(formatted)) {
      found.push(formatted);
    }
  }
  return found;
}
