export type SourceConfidence = "verified" | "degraded" | "pending" | "user-provided";

export interface DataSourceRef {
  id: string;
  label: string;
  url?: string;
  datasetVintage?: string;
  fetchedAt?: string;
  confidence: SourceConfidence;
}

export interface SourcedClaim {
  id: string;
  label: string;
  displayValue?: string;
  numericValue?: number | null;
  section:
    | "adjusted_value"
    | "compensation"
    | "tax"
    | "cost_of_living"
    | "benefits"
    | "commute"
    | "signal"
    | "risk"
    | "benchmark"
    | "hidden_value";
  source: DataSourceRef;
  methodologyNote?: string;
  degraded?: boolean;
}
