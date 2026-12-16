export const annualFees = { "Core POS": 10000, "Growth Suite": 18000, Enterprise: 28000 };
export function subscriptionFee(plan: string, annualFee: number, cycle?: string) {
  const monthly: Record<string, number> = { "Core POS": 1099, "Growth Suite": 1899, Enterprise: 2999 };
  return cycle === "monthly" ? monthly[plan] : annualFee;
}
export function subscriptionAmount(plan: string, annualFee: number, cycle: string) {
  return Math.round(subscriptionFee(plan, annualFee, cycle) * 118);
}
