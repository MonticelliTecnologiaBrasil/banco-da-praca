import { describe, expect, it } from "vitest";
import { parseFeatures } from "./features";

describe("parseFeatures", () => {
  it("retorna vazio para valores nulos ou vazios", () => {
    expect(parseFeatures(null)).toEqual([]);
    expect(parseFeatures(undefined)).toEqual([]);
    expect(parseFeatures("")).toEqual([]);
    expect(parseFeatures([])).toEqual([]);
  });

  it("aceita array de strings", () => {
    expect(parseFeatures(["Fluxo de caixa", "Boletos"])).toEqual([
      "Fluxo de caixa",
      "Boletos",
    ]);
  });

  it("aceita array serializado como string JSON", () => {
    expect(parseFeatures('["Fluxo de caixa", "Boletos"]')).toEqual([
      "Fluxo de caixa",
      "Boletos",
    ]);
  });

  it("aceita JSON serializado duas vezes", () => {
    expect(parseFeatures(JSON.stringify(JSON.stringify(["Item 1", "Item 2"])))).toEqual([
      "Item 1",
      "Item 2",
    ]);
  });

  it("aceita objeto com envelope", () => {
    expect(
      parseFeatures({ funcionalidades: ["Fluxo de caixa", "Boletos"] })
    ).toEqual(["Fluxo de caixa", "Boletos"]);
  });

  it("aceita objetos nomeados com descrição", () => {
    expect(
      parseFeatures([
        { nome: "Fluxo de caixa", descricao: "Em tempo real" },
        { title: "Boletos" },
      ])
    ).toEqual(["Fluxo de caixa: Em tempo real", "Boletos"]);
  });

  it("aceita mapa de booleanos", () => {
    expect(
      parseFeatures({ fluxo_de_caixa: true, emissao_boletos: true, ativo: false })
    ).toEqual(["Fluxo de caixa", "Emissao boletos"]);
  });

  it("aceita mapa de chave/valor", () => {
    expect(parseFeatures({ integracoes: ["CRM", "ERP"], suporte: "24/7" })).toEqual([
      "Integracoes: CRM",
      "Integracoes: ERP",
      "Suporte: 24/7",
    ]);
  });

  it("aceita texto puro com marcadores e quebras de linha", () => {
    expect(parseFeatures("- Item 1\n- Item 2\n1. Item 3")).toEqual([
      "Item 1",
      "Item 2",
      "Item 3",
    ]);
  });

  it("aceita texto puro separado por vírgulas", () => {
    expect(parseFeatures("Item 1, Item 2, Item 3")).toEqual([
      "Item 1",
      "Item 2",
      "Item 3",
    ]);
  });

  it("remove duplicatas ignorando maiúsculas/minúsculas", () => {
    expect(parseFeatures(["Boletos", "boletos", " Boletos "])).toEqual(["Boletos"]);
  });
});
