const DEFAULT_FORMATS = ["%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%d.%m.%Y"] as const;

type DateParts = { year: number; month: number; day: number };

function parseFormat(value: string, format: string): DateParts | null {
  const trimmed = value.trim();

  if (format === "%d/%m/%Y") {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
    if (!match) return null;
    return { day: Number(match[1]), month: Number(match[2]), year: Number(match[3]) };
  }
  if (format === "%Y-%m-%d") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  }
  if (format === "%d-%m-%Y") {
    const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
    if (!match) return null;
    return { day: Number(match[1]), month: Number(match[2]), year: Number(match[3]) };
  }
  if (format === "%d.%m.%Y") {
    const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
    if (!match) return null;
    return { day: Number(match[1]), month: Number(match[2]), year: Number(match[3]) };
  }
  return null;
}

function isValidDate(parts: DateParts): boolean {
  const date = new Date(parts.year, parts.month - 1, parts.day);
  return (
    date.getFullYear() === parts.year &&
    date.getMonth() === parts.month - 1 &&
    date.getDate() === parts.day
  );
}

function compareDate(a: DateParts, b: DateParts): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export interface ValidateDateOptions {
  format?: string;
  min?: DateParts;
  max?: DateParts;
}

/** Validate a date in common official-gazette formats. */
export function validateDate(value: string, options: ValidateDateOptions = {}): boolean {
  const formats = options.format ? [options.format] : DEFAULT_FORMATS;
  let parsed: DateParts | null = null;

  for (const format of formats) {
    const candidate = parseFormat(value, format);
    if (candidate && isValidDate(candidate)) {
      parsed = candidate;
      break;
    }
  }

  if (!parsed) {
    return false;
  }
  if (options.min && compareDate(parsed, options.min) < 0) {
    return false;
  }
  if (options.max && compareDate(parsed, options.max) > 0) {
    return false;
  }
  return true;
}

/** Parse a date string into parts, or null if invalid. */
export function parseDate(value: string): DateParts | null {
  for (const format of DEFAULT_FORMATS) {
    const candidate = parseFormat(value, format);
    if (candidate && isValidDate(candidate)) {
      return candidate;
    }
  }
  return null;
}

/** Check whether a date range is coherent (start <= end). */
export function datesCoherent(start: string, end: string): boolean {
  const startDate = parseDate(start);
  const endDate = parseDate(end);
  if (!startDate || !endDate) {
    return false;
  }
  return compareDate(startDate, endDate) <= 0;
}
