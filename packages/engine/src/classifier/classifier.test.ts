import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { getCasesDir } from "../paths.js";
import { segmentText } from "../reader/index.js";
import { classifyBlock, isRepublication } from "./index.js";

describe("classifyBlock", () => {
  it("marks dispensa as relevant with CNPJ", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "2º Termo Aditivo ao Contrato nº 001/2022 – Procedimento de Contratação: " +
          "Dispensa nº 001/2022 – Contratado: Matias Ltda (CNPJ nº 14.813.501/0001-00)",
      },
      { gazetteDate: "2024-02-29" },
    );
    expect(act.tipo).toBe("dispensa_licitacao");
    expect(act.relevante).toBe(true);
    expect(act.contratado_cnpj).toBe("14.813.501/0001-00");
  });

  it("filters republicated retirement", () => {
    const act = classifyBlock(
      {
        indice: 1,
        texto:
          "PORTARIA N. 009/2017 DE, 03 DE JULHO DE 2017.\n" +
          "CONCEDE APOSENTADORIA VOLUNTÁRIA\n" +
          "PREFEITURA MUNICIPAL DE BATALHA - AL, EM, 03 DE JULHO DE 2017.",
      },
      { gazetteDate: "2024-03-11" },
    );
    expect(act.tipo).toBe("nomeacao");
    expect(act.relevante).toBe(false);
    expect(act.republicado).toBe(true);
  });

  it("filters convocatoria without contract", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "AVISO DE CONTRATAÇÃO DIRETA Como não houve recebimento de PROPOSTAS, " +
          "recebendo Propostas Financeiras para o Processo Administrativo.",
      },
      { gazetteDate: "2024-03-11" },
    );
    expect(act.relevante).toBe(false);
  });

  it("accepts inexigibilidade with authorization", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "AVISO DE INEXIGIBILIDADE DE LICITAÇÃO AUTORIZO o objeto do certame. " +
          "Contrato nº 004/2024. Contratado: INSTITUTO XYZ, CNPJ/MF nº 22.831.828/0001-24.",
      },
      { gazetteDate: "2024-03-04" },
    );
    expect(act.tipo).toBe("dispensa_licitacao");
    expect(act.relevante).toBe(true);
  });

  it("filters covid health note", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "NOTA INFORMATIVA ASSUNTO: SUSPENSÃO DAS CIRURGIAS ELETIVAS " +
          "DEVIDO AO AUMENTO DE CASOS POSITIVOS PARA COVID-19.",
      },
      { gazetteDate: "2022-02-01" },
    );
    expect(act.relevante).toBe(false);
  });

  it("keeps budget decree relevant", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "DECRETO MUNICIPAL Nº 420 DE 01 DE DEZEMBRO DE 2021. " +
          "ABRE NO ORÇAMENTO VIGENTE CRÉDITO ADICIONAL SUPLEMENTAR. " +
          "Art. 1.º Fica aberto crédito adicional na importância de R$140.000,00",
      },
      { gazetteDate: "2022-01-31" },
    );
    expect(act.tipo).toBe("outros_relevantes");
    expect(act.relevante).toBe(true);
    expect(act.valor).toBe(140_000);
    expect(act.contratado_cnpj).toBeNull();
    expect(act.evidencia_trecho).toContain("DECRETO MUNICIPAL");
  });

  it("filters designation portaria", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "EXTRATO DE PUBLICAÇÃO DA PORTARIA Nº 22/2021, DE 04 DE MAIO DE 2021. " +
          "DESIGNA SERVIDORES PARA ACOMPANHAR E FISCALIZAR A PARCERIA.",
      },
      { gazetteDate: "2021-05-05" },
    );
    expect(act.relevante).toBe(false);
  });

  it("filters appointment decree", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "DECRETO N° 20.928 DE 30 DE ABRIL DE 2021. " +
          "O PREFEITO MUNICIPAL DE TERESINA resolve NOMEAR para exercerem os seguintes cargos.",
      },
      { gazetteDate: "2021-05-05" },
    );
    expect(act.relevante).toBe(false);
  });

  it("filters addendum without value", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "TERMO ADITIVO Nº 003 AO CONTRATO Nº 085/2019. " +
          "REFERENTE A CONCORRÊNCIA Nº 37/2019. EMPRESA: CWC CONSTRUTORA LTDA - EPP",
      },
      { gazetteDate: "2021-05-05" },
    );
    expect(act.relevante).toBe(false);
  });

  it("filters public call waiver", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "DISPENSA DE CHAMAMENTO PÚBLICO, VISANDO A CELEBRAÇÃO DE TERMOS DE FOMENTO " +
          "ENTRE O MUNICÍPIO E ORGANIZAÇÕES DA SOCIEDADE CIVIL.",
      },
      { gazetteDate: "2021-10-11" },
    );
    expect(act.relevante).toBe(false);
  });

  it("filters budget decree embedded in DOM page", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "1DOM - Teresina - Ano 2021 - nº 3.174 Quarta-feira, 22 de dezembro de 2021\n" +
          "DECRETO Nº 21.938 DE 20 DE DEZEMBRO DE 2021\n" +
          "Abre Crédito Suplementar no Orçamento-Programa vigente, no valor de R$ 300.000,00",
      },
      { gazetteDate: "2021-12-22" },
    );
    expect(act.relevante).toBe(false);
  });

  it("filters addendum extract without value", () => {
    const act = classifyBlock(
      {
        indice: 0,
        texto:
          "EXTRATO DO TERMO ADITIVO Nº 05 AO CONTRATO Nº 027/2020. " +
          "EMPRESA: AGRIMAZA INDUSTRIAL E MINERAÇÃO LTDA - EPP. CNPJ: 07.686.322/0001-85",
      },
      { gazetteDate: "2021-12-22" },
    );
    expect(act.relevante).toBe(false);
  });
});

describe("isRepublication", () => {
  it("detects older ordinance year", () => {
    const block = "PORTARIA N. 013/2015 DE, 02 DE OUTUBRO DE 2015.";
    expect(isRepublication(block, new Date("2024-03-11"))).toBe(true);
    expect(isRepublication(block, new Date("2015-10-02"))).toBe(false);
  });
});

describe("case 2700706_2024-03-11", () => {
  it("has zero relevant acts after classification", async () => {
    const text = await readFile(join(getCasesDir(), "2700706_2024-03-11.txt"), "utf-8");
    const blocks = segmentText(text);
    const acts = blocks.map((block) => classifyBlock(block, { gazetteDate: "2024-03-11" }));
    const relevant = acts.filter((act) => act.relevante);
    expect(relevant).toHaveLength(0);
  });
});
