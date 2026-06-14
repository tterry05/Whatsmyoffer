import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

const API_BASE = "https://api.api-ninjas.com/v1";

async function apiNinjasGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, {
    headers: { "X-Api-Key": env.API_NINJAS_KEY },
  });

  if (!response.ok) {
    logger.warn("api_ninjas_http_error", { path, status: response.status });
    throw new Error(`API Ninjas request failed (${response.status}) for ${path}`);
  }

  return response.json() as Promise<T>;
}

interface IncomeTaxResponse {
  federal_effective_rate?: number;
  state_effective_rate?: number;
  total_effective_rate?: number;
  total_tax?: number;
}

export async function fetchStateIncomeTax(input: {
  state: string;
  income: number;
  filingStatus?: "single" | "married";
}): Promise<{
  state: string;
  income: number;
  stateIncomeTaxRate: number;
  totalEffectiveRate: number;
  totalTax: number;
}> {
  const data = await apiNinjasGet<IncomeTaxResponse[]>("/incometax", {
    country: "US",
    state: input.state.toUpperCase(),
    income: String(input.income),
    filing_status: input.filingStatus ?? "single",
  });

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error(`API Ninjas returned no income tax data for ${input.state}`);
  }

  return {
    state: input.state.toUpperCase(),
    income: input.income,
    stateIncomeTaxRate: row.state_effective_rate ?? 0,
    totalEffectiveRate: row.total_effective_rate ?? 0,
    totalTax: row.total_tax ?? 0,
  };
}

interface CityCostOfLivingResponse {
  city?: string;
  state?: string;
  cost_of_living_index?: number;
  housing_cost_index?: number;
  groceries_cost_index?: number;
  transportation_cost_index?: number;
}

export async function fetchCityCostOfLiving(input: {
  city: string;
  state: string;
}): Promise<{
  city: string;
  state: string;
  colIndex: number;
  housingIndex: number;
}> {
  const data = await apiNinjasGet<CityCostOfLivingResponse[]>("/citycostofliving", {
    city: input.city,
    state: input.state.toUpperCase(),
    country: "US",
  });

  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.cost_of_living_index) {
    throw new Error(
      `API Ninjas returned no cost-of-living data for ${input.city}, ${input.state}`
    );
  }

  return {
    city: row.city ?? input.city,
    state: row.state ?? input.state.toUpperCase(),
    colIndex: row.cost_of_living_index,
    housingIndex: row.housing_cost_index ?? row.cost_of_living_index,
  };
}
