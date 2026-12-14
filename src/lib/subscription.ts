export type OutletBlockReason =
  | "suspended"
  | "trial_expired"
  | "subscription_expired"
  | null;

export interface OutletAccessState {
  allowed: boolean;
  reason: OutletBlockReason;
  daysRemaining: number | null;
  expiresAt: string | null;
  isTrial: boolean;
}

interface OutletAccessInput {
  status?: string | null;
  trial_ends_at?: string | null;
  subscription_ends_at?: string | null;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function getOutletAccessState(
  outlet: OutletAccessInput | null | undefined,
  nowMs: number = Date.now()
): OutletAccessState {
  if (!outlet) {
    return {
      allowed: false,
      reason: "suspended",
      daysRemaining: 0,
      expiresAt: null,
      isTrial: false,
    };
  }

  if (outlet.status !== "active" && outlet.status !== "trial") {
    return {
      allowed: false,
      reason: "suspended",
      daysRemaining: 0,
      expiresAt: outlet.subscriptionEndsAt || outlet.subscription_ends_at || outlet.trialEndsAt || outlet.trial_ends_at || null,
      isTrial: false,
    };
  }

  const trialEnds = outlet.trialEndsAt ?? outlet.trial_ends_at ?? null;
  const subEnds = outlet.subscriptionEndsAt ?? outlet.subscription_ends_at ?? null;

  if (outlet.status === "trial") {
    if (trialEnds) {
      const endMs = Date.parse(trialEnds);
      if (!Number.isNaN(endMs)) {
        const diffDays = Math.ceil((endMs - nowMs) / MS_PER_DAY);
        if (endMs <= nowMs) {
          return {
            allowed: false,
            reason: "trial_expired",
            daysRemaining: 0,
            expiresAt: trialEnds,
            isTrial: true,
          };
        }
        return {
          allowed: true,
          reason: null,
          daysRemaining: diffDays,
          expiresAt: trialEnds,
          isTrial: true,
        };
      }
    }
    return {
      allowed: false,
      reason: "trial_expired",
      daysRemaining: 0,
      expiresAt: trialEnds,
      isTrial: true,
    };
  }

  // Active paid subscription
  if (subEnds) {
    const endMs = Date.parse(subEnds);
    if (!Number.isNaN(endMs)) {
      const diffDays = Math.ceil((endMs - nowMs) / MS_PER_DAY);
      if (endMs <= nowMs) {
        return {
          allowed: false,
          reason: "subscription_expired",
          daysRemaining: 0,
          expiresAt: subEnds,
          isTrial: false,
        };
      }
      return {
        allowed: true,
        reason: null,
        daysRemaining: diffDays,
        expiresAt: subEnds,
        isTrial: false,
      };
    }
  }

  return {
    allowed: false,
    reason: "subscription_expired",
    daysRemaining: 0,
    expiresAt: subEnds,
    isTrial: false,
  };
}
