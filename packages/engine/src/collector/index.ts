import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { API_BASE, DEFAULT_TIMEOUT_MS, getCasesDir } from "../paths.js";
import { GazetteSchema, type Gazette } from "../types/index.js";

interface GazetteApiItem {
  territory_id: string;
  territory_name?: string;
  state_code?: string;
  date: string;
  edition?: string | number;
  url: string;
  txt_url?: string | null;
  is_extra_edition?: boolean;
}

interface GazettesApiResponse {
  gazettes?: GazetteApiItem[];
}

interface CitiesApiResponse {
  cities?: Array<{ id: string; name: string; state_code: string; level?: string | number }>;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJson<T>(path: string, params?: Record<string, string | number>): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (response.status === 429) {
        await sleep(1_000 * (attempt + 1));
        continue;
      }
      if (!response.ok) {
        throw new Error(`Querido Diário API error ${response.status}: ${response.statusText}`);
      }
      return (await response.json()) as T;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`Querido Diário API error 429: Too Many Requests (retries exhausted)`);
}

function toGazette(item: GazetteApiItem): Gazette {
  return GazetteSchema.parse({
    territoryId: item.territory_id,
    territoryName: item.territory_name ?? "",
    stateCode: item.state_code ?? "",
    date: item.date,
    edition: String(item.edition ?? ""),
    pdfUrl: item.url,
    txtUrl: item.txt_url ?? null,
    isExtraEdition: Boolean(item.is_extra_edition),
  });
}

/** Return all cities indexed by Querido Diário. */
export async function listCities(): Promise<CitiesApiResponse["cities"]> {
  const payload = await getJson<CitiesApiResponse>("/cities");
  return payload.cities ?? [];
}

/** Return cities filtered by administrative level (default: level 3 municipalities). */
export async function listCitiesByLevel(level = "3"): Promise<NonNullable<CitiesApiResponse["cities"]>> {
  const cities = await listCities();
  return (cities ?? []).filter((city) => String(city.level) === level);
}

export interface SearchGazettesOptions {
  size?: number;
  startDate?: string;
  endDate?: string;
  publishedSince?: string;
  publishedUntil?: string;
  offset?: number;
}

export interface SearchGazettesResult {
  gazettes: Gazette[];
  totalGazettes: number;
}

function buildGazetteSearchParams(
  territoryId: string | undefined,
  options: SearchGazettesOptions = {},
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    size: options.size ?? 10,
  };
  if (territoryId) {
    params.territory_ids = territoryId;
  }
  if (options.startDate) {
    params.start_date = options.startDate;
  }
  if (options.endDate) {
    params.end_date = options.endDate;
  }
  if (options.publishedSince) {
    params.published_since = options.publishedSince;
  }
  if (options.publishedUntil) {
    params.published_until = options.publishedUntil;
  }
  if (options.offset !== undefined) {
    params.offset = options.offset;
  }
  return params;
}

/** Search gazettes for a municipality (IBGE territory id). */
export async function searchGazettes(
  territoryId: string,
  options: SearchGazettesOptions = {},
): Promise<Gazette[]> {
  const result = await searchGazettesWithTotal(territoryId, options);
  return result.gazettes;
}

/** Search gazettes and return API total count. */
export async function searchGazettesWithTotal(
  territoryId: string | undefined,
  options: SearchGazettesOptions = {},
): Promise<SearchGazettesResult> {
  const payload = await getJson<GazettesApiResponse & { total_gazettes?: number }>(
    "/gazettes",
    buildGazetteSearchParams(territoryId, options),
  );
  return {
    gazettes: (payload.gazettes ?? []).map(toGazette),
    totalGazettes: payload.total_gazettes ?? (payload.gazettes ?? []).length,
  };
}

/** Fetch UTF-8 text length for a gazette TXT URL (0 if missing or failed). */
export async function fetchTxtCharCount(txtUrl: string | null | undefined): Promise<number> {
  if (!txtUrl) {
    return 0;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(txtUrl, { signal: controller.signal });
    if (!response.ok) {
      return 0;
    }
    const text = await response.text();
    return text.length;
  } catch {
    return 0;
  } finally {
    clearTimeout(timeout);
  }
}

/** Download a remote file to a local path. */
export async function downloadFile(url: string, destination: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Download failed ${response.status}: ${url}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await mkdir(resolve(destination, ".."), { recursive: true });
    await writeFile(destination, buffer);
    return destination;
  } finally {
    clearTimeout(timeout);
  }
}

export function gazetteSlug(gazette: Gazette): string {
  return `${gazette.territoryId}_${gazette.date}`;
}

export interface DownloadedGazettePaths {
  pdf: string;
  txt?: string;
  meta: string;
}

/** Download PDF, optional TXT, and metadata for a gazette into data/cases/. */
export async function downloadGazette(
  gazette: Gazette,
  destDir = getCasesDir(),
): Promise<DownloadedGazettePaths> {
  const slug = gazetteSlug(gazette);
  const paths: DownloadedGazettePaths = {
    pdf: await downloadFile(gazette.pdfUrl, resolve(destDir, `${slug}.pdf`)),
    meta: resolve(destDir, `${slug}.meta.json`),
  };

  if (gazette.txtUrl) {
    paths.txt = await downloadFile(gazette.txtUrl, resolve(destDir, `${slug}.txt`));
  }

  const meta = {
    territory_id: gazette.territoryId,
    territory_name: gazette.territoryName,
    state_code: gazette.stateCode,
    date: gazette.date,
    edition: gazette.edition,
    pdf_url: gazette.pdfUrl,
    txt_url: gazette.txtUrl,
    is_extra_edition: gazette.isExtraEdition,
  };
  await writeFile(paths.meta, JSON.stringify(meta, null, 2), "utf-8");
  return paths;
}

/** Download test gazettes (default: Batalha AL, IBGE 2700706). */
export async function downloadTestGazettes(
  territoryId = "2700706",
  quantity = 3,
  destDir = getCasesDir(),
): Promise<DownloadedGazettePaths[]> {
  const gazettes = await searchGazettes(territoryId, { size: quantity });
  if (gazettes.length === 0) {
    throw new Error(`No gazettes found for territory ${territoryId}`);
  }
  return Promise.all(gazettes.slice(0, quantity).map((gazette) => downloadGazette(gazette, destDir)));
}
