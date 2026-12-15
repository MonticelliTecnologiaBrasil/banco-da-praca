import { getToken } from "@/api/client";

export type SelectedSolution = {
  solutionId: string;
  solutionName: string;
  category: string;
  fullDescription: string;
  planId?: string;
  planName?: string;
  priceMonthly?: number | null;
  priceOnce?: number | null;
  billingType?: string;
};

const STORAGE_KEY = "bancodapraca:selected-solution";

/**
 * Guarda a solução/plano escolhidos no catálogo para sobreviver ao redirect de
 * login. sessionStorage mantém o estado apenas na aba atual, o que é suficiente
 * para o fluxo "catálogo -> login -> nova solicitação".
 */
export function saveSolutionSelection(selection: SelectedSolution) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Se o navegador bloquear o storage, o fluxo continua funcionando, apenas
    // sem o preenchimento automático.
  }
}

export function getSolutionSelection(): SelectedSolution | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<SelectedSolution> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (!parsed.solutionId || !parsed.solutionName) return null;

    return {
      solutionId: String(parsed.solutionId),
      solutionName: String(parsed.solutionName),
      category: String(parsed.category ?? ""),
      fullDescription: String(parsed.fullDescription ?? ""),
      planId: parsed.planId != null ? String(parsed.planId) : undefined,
      planName: parsed.planName != null ? String(parsed.planName) : undefined,
      priceMonthly: typeof parsed.priceMonthly === "number" ? parsed.priceMonthly : null,
      priceOnce: typeof parsed.priceOnce === "number" ? parsed.priceOnce : null,
      billingType: parsed.billingType != null ? String(parsed.billingType) : undefined,
    };
  } catch {
    return null;
  }
}

export function clearSolutionSelection() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignora falhas de storage
  }
}

export function isAuthenticated() {
  return Boolean(getToken());
}

/**
 * Converte o preço do plano em uma das faixas de orçamento da solicitação.
 */
export function budgetRangeFromPrice(price?: number | null): string | null {
  if (price == null || !Number.isFinite(price) || price <= 0) return null;
  if (price <= 1000) return "ate_1k";
  if (price <= 5000) return "1k_5k";
  if (price <= 15000) return "5k_15k";
  if (price <= 50000) return "15k_50k";
  return "acima_50k";
}
