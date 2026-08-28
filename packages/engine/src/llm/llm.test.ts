import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { getFixturesDir } from "../paths.js";
import { cacheKey, complete, fixturesDir } from "./index.js";

describe("fixturesDir", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to data/fixtures/llm", () => {
    expect(fixturesDir()).toBe(getFixturesDir());
    expect(fixturesDir()).toMatch(/data\/fixtures\/llm$/);
  });

  it("respects APURA_FIXTURES_DIR override", () => {
    vi.stubEnv("APURA_FIXTURES_DIR", "data/fixtures/custom");
    expect(fixturesDir()).toContain("data/fixtures/custom");
  });
});

describe("complete", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    delete process.env.LLM_API_KEY;
  });

  it("reads Teresina cached fixture when APURA_USE_FIXTURES=1", async () => {
    vi.stubEnv("APURA_USE_FIXTURES", "1");
    const fixturePath = join(getFixturesDir(), "0b03c5db6edb03a2.json");
    const payload = JSON.parse(await readFile(fixturePath, "utf-8")) as {
      prompt: string;
      model: string;
      response: string;
    };

    const response = await complete(payload.prompt, { model: payload.model });
    expect(response).toBe(payload.response);
    expect(response).toContain("expediente");
  });

  it("returns stub when fixture is missing", async () => {
    vi.stubEnv("APURA_USE_FIXTURES", "1");
    const response = await complete("prompt inexistente para teste stub xyz");
    expect(response.startsWith("[stub]")).toBe(true);
  });
});

describe("cacheKey", () => {
  it("is deterministic", () => {
    expect(cacheKey("abc", "gpt-4o-mini")).toBe(cacheKey("abc", "gpt-4o-mini"));
    expect(cacheKey("abc", "gpt-4o-mini")).not.toBe(cacheKey("abd", "gpt-4o-mini"));
  });
});
