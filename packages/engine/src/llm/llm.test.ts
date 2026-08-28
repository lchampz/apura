import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getFixturesDir } from "../paths.js";
import { cacheKey, complete, fixturesDir } from "./index.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("fixturesDir", () => {
  it("defaults to data/fixtures/llm under repo root", () => {
    expect(fixturesDir()).toBe(getFixturesDir());
    expect(fixturesDir()).toMatch(/data\/fixtures\/llm$/);
  });

  it("honors APURA_FIXTURES_DIR override", () => {
    vi.stubEnv("APURA_FIXTURES_DIR", "data/fixtures/custom");
    expect(fixturesDir()).toBe(join(process.cwd(), "data/fixtures/custom"));
  });
});

describe("complete", () => {
  it("loads Teresina cached fixture", async () => {
    vi.stubEnv("APURA_USE_FIXTURES", "1");
    vi.stubEnv("LLM_API_KEY", "");
    const fixturePath = join(fixturesDir(), "0b03c5db6edb03a2.json");
    const payload = JSON.parse(await readFile(fixturePath, "utf-8")) as {
      prompt: string;
      model: string;
      response: string;
    };
    const response = await complete(payload.prompt, { model: payload.model });
    expect(response).toBe(payload.response);
    expect(response).toContain("expediente");
  });

  it("returns stub when fixture missing", async () => {
    vi.stubEnv("APURA_USE_FIXTURES", "1");
    vi.stubEnv("LLM_API_KEY", "");
    const response = await complete("prompt inexistente para teste stub xyz");
    expect(response.startsWith("[stub]")).toBe(true);
  });
});

describe("cacheKey", () => {
  it("is deterministic for same input", () => {
    expect(cacheKey("abc", "gpt-4o-mini")).toBe(cacheKey("abc", "gpt-4o-mini"));
    expect(cacheKey("abc", "gpt-4o-mini")).not.toBe(cacheKey("abd", "gpt-4o-mini"));
  });
});
