import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { getFixturesDir } from "../paths.js";

export function fixturesDir(): string {
  return getFixturesDir();
}

export function cacheKey(prompt: string, model: string): string {
  const raw = `${model}:${prompt}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

function fixturePath(key: string): string {
  return join(fixturesDir(), `${key}.json`);
}

export async function complete(
  prompt: string,
  options: { model?: string } = {},
): Promise<string> {
  const model = options.model ?? process.env.LLM_MODEL ?? "gpt-4o-mini";
  const useFixtures = process.env.APURA_USE_FIXTURES === "1";
  const key = cacheKey(prompt, model);
  const path = fixturePath(key);

  if (useFixtures) {
    try {
      const raw = await readFile(path, "utf-8");
      const payload = JSON.parse(raw) as { response: string };
      return payload.response;
    } catch {
      // fall through to API or stub
    }
  }

  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    return "[stub] configure LLM_API_KEY ou APURA_USE_FIXTURES=1";
  }

  const base = process.env.LLM_BASE_URL ?? "https://api.openai.com/v1";
  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`LLM request failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as {
    choices: Array<{ message: { content: string } }>;
  };
  const content = data.choices[0]?.message.content ?? "";

  await mkdir(dirname(path), { recursive: true });
  await writeFile(
    path,
    JSON.stringify({ prompt, model, response: content }, null, 2),
    "utf-8",
  );

  return content;
}
