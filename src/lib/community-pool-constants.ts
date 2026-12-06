export const MIN_POOL_CONTRIBUTION = 100;
export const MAX_POOL_CONTRIBUTION = 200_000_000;

export type PoolTenorMonths = 9 | 12;

export interface CommunityPoolPlan {
  tenorMonths: PoolTenorMonths;
  profitRate: number;
  profitPct: number;
  label: string;
  badge: string;
  description: string;
}

export const COMMUNITY_POOL_PLANS: Record<PoolTenorMonths, CommunityPoolPlan> = {
  9: {
    tenorMonths: 9,
    profitRate: 0.12,
    profitPct: 12,
    label: "9 Months Growth Pool",
    badge: "12% Profit",
    description: "Contribute for a 9-month cycle and earn a 12% fixed profit return upon maturity.",
  },
  12: {
    tenorMonths: 12,
    profitRate: 0.15,
    profitPct: 15,
    label: "12 Months Annual Pool",
    badge: "15% Profit",
    description: "Contribute for a 12-month cycle and earn a 15% fixed profit return upon maturity.",
  },
};

export const POOL_PRESET_AMOUNTS = [
  1000,
  10000,
  50000,
  250000,
  1000000,
  5000000,
];

export function calculatePoolProjection(amount: number, tenorMonths: PoolTenorMonths) {
  const plan = COMMUNITY_POOL_PLANS[tenorMonths];
  const validAmount = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0;
  const expectedProfit = Math.round(validAmount * plan.profitRate * 100) / 100;
  const expectedReturn = Math.round((validAmount + expectedProfit) * 100) / 100;
  const maturesAt = new Date();
  maturesAt.setMonth(maturesAt.getMonth() + tenorMonths);

  return {
    principal: validAmount,
    tenorMonths,
    profitRate: plan.profitRate,
    profitPct: plan.profitPct,
    expectedProfit,
    expectedReturn,
    maturesAt,
  };
}

export function formatNaira(amount: number) {
  return `₦${new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount || 0)}`;
}

export interface NigerianBankOption {
  code: string;
  name: string;
}

export const NIGERIAN_BANKS: NigerianBankOption[] = [
  { code: "044", name: "Access Bank" },
  { code: "058", name: "Guaranty Trust Bank (GTBank)" },
  { code: "057", name: "Zenith Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa (UBA)" },
  { code: "070", name: "Fidelity Bank" },
  { code: "032", name: "Union Bank of Nigeria" },
  { code: "232", name: "Sterling Bank" },
  { code: "221", name: "Stanbic IBTC Bank" },
  { code: "035", name: "Wema Bank" },
  { code: "214", name: "First City Monument Bank (FCMB)" },
  { code: "050", name: "Ecobank Nigeria" },
  { code: "082", name: "Keystone Bank" },
  { code: "076", name: "Polaris Bank" },
  { code: "215", name: "Unity Bank" },
  { code: "101", name: "Providus Bank" },
  { code: "301", name: "Jaiz Bank" },
  { code: "302", name: "TAJBank" },
  { code: "102", name: "Titan Trust Bank" },
  { code: "50211", name: "Kuda Microfinance Bank" },
  { code: "999992", name: "OPay Digital Services" },
  { code: "50515", name: "Moniepoint Microfinance Bank" },
  { code: "999991", name: "PalmPay" },
];

