export interface GstComponentRates {
  totalGstRate: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  utgstRate?: number;
}

export function buildComponentRates(
  totalGstRate: number,
): GstComponentRates {
  const half = totalGstRate / 2;

  return {
    totalGstRate,
    cgstRate: half,
    sgstRate: half,
    igstRate: totalGstRate,
  };
}
