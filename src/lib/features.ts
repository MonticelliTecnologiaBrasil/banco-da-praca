/**
 * Normaliza o campo `features`/`funcionalidades` vindo da API.
 *
 * O banco pode guardar esse campo de várias formas, dependendo de como o
 * registro foi cadastrado:
 *  - array JSON:            ["Fluxo de caixa", "Boletos"]
 *  - string JSON:           "[\"Fluxo de caixa\", \"Boletos\"]"
 *  - objeto com envelope:   {"funcionalidades": ["Fluxo de caixa", "Boletos"]}
 *  - objeto/item nomeado:   [{"nome": "Fluxo de caixa", "descricao": "Tempo real"}]
 *  - mapa de flags:         {"fluxo_de_caixa": true, "boletos": true}
 *  - texto puro:            "- Fluxo de caixa\n- Boletos"
 *
 * O retorno é sempre string[] para ser renderizado como uma lista vertical.
 */

const WRAPPER_KEYS = new Set([
  "features",
  "funcionalidades",
  "items",
  "itens",
  "list",
  "lista",
  "values",
  "valores",
  "recursos",
]);

const LABEL_KEYS = new Set([
  "nome",
  "name",
  "titulo",
  "title",
  "label",
  "rotulo",
  "funcionalidade",
  "feature",
  "texto",
  "text",
  "valor",
  "value",
]);

const DESCRIPTION_KEYS = new Set([
  "descricao",
  "description",
  "detalhes",
  "details",
]);

const normalizeKey = (key: string) =>
  key
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const prettifyKey = (key: string) => {
  const text = key.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const scalarToString = (value: unknown): string => {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
};

const tryParseJson = (raw: string): unknown => {
  const trimmed = raw.trim();
  // Só tenta interpretar como JSON quando o texto realmente parece JSON.
  // Isso evita transformar "true", "123" ou uma frase qualquer em valor.
  if (!/^[[{"']/.test(trimmed)) return undefined;

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return undefined;
  }
};

const stripBullet = (value: string) =>
  value
    .replace(/^\s*(?:[-•*·]|\d+[.)])\s*/, "")
    .trim();

const splitPlainText = (raw: string): string[] => {
  const normalized = raw.replace(/\r\n?/g, "\n");

  let parts: string[];
  if (normalized.includes("\n")) {
    parts = normalized.split("\n");
  } else if (/[;|]/.test(normalized)) {
    parts = normalized.split(/[;|]/);
  } else if (/,\s*[-•*·]\s+/.test(normalized)) {
    // Ex.: "- Item 1, - Item 2, - Item 3"
    parts = normalized.split(/\s*,\s*(?=[-•*·]\s+)/);
  } else {
    const commaParts = normalized.split(/\s*,\s*/);
    parts = commaParts.length > 1 && commaParts.every((p) => p.length <= 80)
      ? commaParts
      : [normalized];
  }

  return parts.map(stripBullet).filter(Boolean);
};

const visit = (
  value: unknown,
  push: (text: string) => void,
  depth = 0
): void => {
  if (value == null || depth > 8) return;

  if (Array.isArray(value)) {
    value.forEach((item) => visit(item, push, depth + 1));
    return;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (!entries.length) return;

    // Formato envelopado: {"funcionalidades": [...]} / {"items": [...]}.
    const wrapper = entries.find(([key]) => WRAPPER_KEYS.has(normalizeKey(key)));
    if (wrapper) {
      visit(wrapper[1], push, depth + 1);
      return;
    }

    // Item nomeado: {"nome": "Fluxo de caixa", "descricao": "Tempo real"}.
    const labelEntry = entries.find(([key]) => LABEL_KEYS.has(normalizeKey(key)));
    const label = labelEntry ? scalarToString(labelEntry[1]) : "";

    if (label) {
      const descEntry = entries.find(
        ([key]) => DESCRIPTION_KEYS.has(normalizeKey(key))
      );
      const description = descEntry ? scalarToString(descEntry[1]) : "";
      push(description && description !== label ? `${label}: ${description}` : label);
      return;
    }

    // Mapa simples: {"fluxo_de_caixa": true, "boletos": "Emissão online"}.
    entries.forEach(([key, item]) => {
      if (item == null || item === true) {
        push(prettifyKey(key));
        return;
      }
      if (item === false) return;

      if (Array.isArray(item)) {
        item.forEach((child) => {
          const childText = scalarToString(child);
          if (childText) push(`${prettifyKey(key)}: ${childText}`);
          else visit(child, push, depth + 1);
        });
        return;
      }

      if (typeof item === "object") {
        visit(item, push, depth + 1);
        return;
      }

      const text = scalarToString(item);
      if (text) push(`${prettifyKey(key)}: ${text}`);
    });
    return;
  }

  if (typeof value === "string") {
    const raw = value.trim();
    if (!raw) return;

    const parsed = tryParseJson(raw);
    if (parsed !== undefined && parsed !== value) {
      visit(parsed, push, depth + 1);
      return;
    }

    splitPlainText(raw).forEach(push);
    return;
  }

  const text = scalarToString(value);
  if (text) push(text);
};

export function parseFeatures(features: unknown): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const push = (value: string) => {
    const text = value.replace(/\s+/g, " ").trim();
    if (!text) return;

    const key = text.toLocaleLowerCase("pt-BR");
    if (seen.has(key)) return;
    seen.add(key);
    result.push(text);
  };

  visit(features, push);
  return result;
}
