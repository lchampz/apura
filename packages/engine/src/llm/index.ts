import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { getFixturesDir } from "../paths.js";

export function fixturesDir(): string {
  return getFixturesDir();
}

function resolveProvider(): string {
  return process.env.LLM_PROVIDER ?? "openai";
}

export function cacheKey(
  prompt: string,
  model: string,
  provider: string = "openai",
): string {
  const raw =
    provider === "openai"
      ? `${model}:${prompt}`
      : `${provider}:${model}:${prompt}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

function fixturePath(key: string): string {
  return join(fixturesDir(), `${key}.json`);
}

function defaultModel(provider: string): string {
  return provider === "anthropic" ? "claude-opus-5" : "gpt-4o-mini";
}

export interface CompleteResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
}

async function completeOpenAI(
  prompt: string,
  model: string,
  apiKey: string,
): Promise<CompleteResult> {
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
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  return {
    content: data.choices[0]?.message.content ?? "",
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
  };
}

async function completeAnthropic(
  prompt: string,
  model: string,
  apiKey: string,
): Promise<CompleteResult> {
  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    messages: [{ role: "user", content: prompt }],
  });
  return {
    content: msg.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join(""),
    inputTokens: msg.usage.input_tokens,
    outputTokens: msg.usage.output_tokens,
  };
}

export async function completeWithUsage(
  prompt: string,
  options: { model?: string } = {},
): Promise<CompleteResult> {
  const provider = resolveProvider();
  const model = options.model ?? process.env.LLM_MODEL ?? defaultModel(provider);
  const useFixtures = process.env.APURA_USE_FIXTURES === "1";
  const key = cacheKey(prompt, model, provider);
  const path = fixturePath(key);

  if (useFixtures) {
    try {
      const raw = await readFile(path, "utf-8");
      const payload = JSON.parse(raw) as {
        response: string;
        inputTokens?: number;
        outputTokens?: number;
      };
      return {
        content: payload.response,
        inputTokens: payload.inputTokens ?? 0,
        outputTokens: payload.outputTokens ?? 0,
      };
    } catch {
      // fall through to API or stub
    }
  }

  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    return {
      content: "[stub] configure LLM_API_KEY ou APURA_USE_FIXTURES=1",
      inputTokens: 0,
      outputTokens: 0,
    };
  }

  const result =
    provider === "anthropic"
      ? await completeAnthropic(prompt, model, apiKey)
      : await completeOpenAI(prompt, model, apiKey);

  await mkdir(dirname(path), { recursive: true });
  await writeFile(
    path,
    JSON.stringify(
      {
        prompt,
        model,
        response: result.content,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
      },
      null,
      2,
    ),
    "utf-8",
  );

  return result;
}

export async function complete(
  prompt: string,
  options: { model?: string } = {},
): Promise<string> {
  const result = await completeWithUsage(prompt, options);
  return result.content;
}
