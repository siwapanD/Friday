// Pure ranking of rate-limit "reset cards" (Codex reset credits, Claude limit resets).
// A card only refills the account it belongs to; the order says which to spend first.

export const EXPIRING_SOON_MS = 3 * 24 * 60 * 60 * 1000;

// Claude grant.clears id -> quota row name returned by the usage service
const CLAUDE_WINDOW_QUOTAS = {
  five_hour: "session (5h)",
  seven_day: "weekly (7d)",
  seven_day_overage_included: "weekly (7d)",
  seven_day_opus: "weekly opus (7d)",
  seven_day_sonnet: "weekly sonnet (7d)",
};

const CODEX_WINDOW_QUOTAS = ["session", "weekly"];

const toTime = (value) => {
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(time) ? time : null;
};

const isEmpty = (quota) => Boolean(quota) && !quota.unlimited && Number(quota.remaining) <= 0;

export function buildCodexCards(account, usage, credits, now = Date.now()) {
  const atLimit = usage?.limitReached === true || CODEX_WINDOW_QUOTAS.some((name) => isEmpty(usage?.quotas?.[name]));
  return (credits?.credits || [])
    .filter((c) => c.status === "available" && (toTime(c.expiresAt) === null || toTime(c.expiresAt) > now))
    .map((c, index) => ({
      ...account,
      id: `${account.connectionId}:codex:${index}`,
      label: "Codex reset credit",
      count: 1,
      expiresAt: c.expiresAt || null,
      usableNow: true,
      atLimit,
    }));
}

export function buildClaudeCards(account, usage, now = Date.now()) {
  return (usage?.resetCredits?.grants || [])
    .filter((g) => g.resetsLeft > 0 && !g.paused && (toTime(g.endsAt) === null || toTime(g.endsAt) > now))
    .map((g) => {
      const atLimit = (g.clears || []).some((id) => isEmpty(usage?.quotas?.[CLAUDE_WINDOW_QUOTAS[id]]));
      const started = toTime(g.startsAt) === null || toTime(g.startsAt) <= now;
      return {
        ...account,
        id: `${account.connectionId}:claude:${g.id}`,
        label: g.label || "Claude limit reset",
        count: g.resetsLeft,
        expiresAt: g.endsAt || null,
        usableNow: started && (g.usableNow === true || !g.useRequiresLimit || atLimit),
        atLimit,
      };
    });
}

/**
 * Order cards: usable and expiring soon, then usable on a limited account,
 * then everything else; earliest expiry first inside each group.
 * Advice: use_now | use_soon | expiring_blocked | hold
 */
export function rankResetCards(cards, now = Date.now()) {
  const annotated = cards.map((card) => {
    const expiry = toTime(card.expiresAt);
    const expiringSoon = expiry !== null && expiry - now <= EXPIRING_SOON_MS;
    let advice = "hold";
    if (card.usableNow && card.atLimit) advice = "use_now";
    else if (expiringSoon) advice = card.usableNow ? "use_soon" : "expiring_blocked";
    const group = card.usableNow && expiringSoon ? 0 : advice === "use_now" ? 1 : 2;
    return { card: { ...card, expiringSoon, advice }, group, expiry: expiry ?? Number.POSITIVE_INFINITY };
  });

  annotated.sort((a, b) => a.group - b.group || (a.expiry === b.expiry ? 0 : a.expiry - b.expiry));
  return annotated.map(({ card }, index) => ({ ...card, order: index + 1 }));
}

export function countAlerts(cards) {
  return cards.filter((c) => c.expiringSoon || c.advice === "use_now").length;
}
