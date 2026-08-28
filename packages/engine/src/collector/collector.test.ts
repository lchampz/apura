import { afterEach, describe, expect, it, vi } from "vitest";

import { gazetteSlug, searchGazettes } from "./index.js";

const BATALHA_RESPONSE = {
  gazettes: [
    {
      territory_id: "2700706",
      territory_name: "Batalha",
      state_code: "AL",
      date: "2024-02-29",
      edition: "1234",
      url: "https://example.com/batalha.pdf",
      txt_url: "https://example.com/batalha.txt",
      is_extra_edition: false,
    },
  ],
};

describe("searchGazettes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches gazettes for Batalha (IBGE 2700706)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => BATALHA_RESPONSE,
    });
    vi.stubGlobal("fetch", fetchMock);

    const gazettes = await searchGazettes("2700706", { size: 3 });

    expect(fetchMock).toHaveBeenCalledOnce();
    const calledUrl = String(fetchMock.mock.calls[0]![0]);
    expect(calledUrl).toContain("territory_ids=2700706");
    expect(gazettes).toHaveLength(1);
    expect(gazettes[0]).toMatchObject({
      territoryId: "2700706",
      territoryName: "Batalha",
      stateCode: "AL",
      date: "2024-02-29",
    });
    expect(gazetteSlug(gazettes[0]!)).toBe("2700706_2024-02-29");
  });
});
