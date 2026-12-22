// Gather reset cards from every active Codex / Claude account. Read-only: never consumes a card.
import "open-sse/index.js";

import { getProviderConnections } from "@/lib/localDb";
import { resolveConnectionProxyConfig } from "@/lib/network/connectionProxy";
import { getUsageForProvider, getCodexRateLimitResetCredits } from "open-sse/services/usage.js";
import { refreshAndUpdateCredentials } from "@/app/api/usage/[connectionId]/route.js";
import { buildClaudeCards, buildCodexCards, countAlerts, rankResetCards } from "./rank.js";
import { getCached, setCached } from "./cache.js";

const isEligible = (c) =>
  c.isActive !== false &&
  ((c.provider === "claude" && c.authType === "oauth") ||
    (c.provider === "codex" && (c.authType === "oauth" || c.authType === "access_token")));

async function readAccount(connection, force) {
  const account = {
    connectionId: connection.id,
    provider: connection.provider,
    account: connection.email || connection.displayName || connection.name || connection.provider,
  };

  try {
    const proxy = await resolveConnectionProxyConfig(connection.providerSpecificData);
    const proxyOptions = {
      connectionProxyEnabled: proxy.connectionProxyEnabled === true,
      connectionProxyUrl: proxy.connectionProxyUrl || "",
      connectionNoProxy: proxy.connectionNoProxy || "",
      vercelRelayUrl: proxy.vercelRelayUrl || "",
      strictProxy: false,
    };

    let current = connection;
    if (current.authType === "oauth") {
      ({ connection: current } = await refreshAndUpdateCredentials(current, false, proxyOptions));
    }

    const usage = await getUsageForProvider(current, proxyOptions, { force });
    // A usage response without quotas is an upstream error, not "no cards"
    if (!usage?.quotas) return { cards: [], error: { ...account, message: usage?.message || "Usage unavailable" } };

    if (current.provider === "claude") return { cards: buildClaudeCards(account, usage) };

    if (!(usage.resetCredits?.availableCount > 0)) return { cards: [] };
    const credits = await getCodexRateLimitResetCredits(current.accessToken, proxyOptions, current.providerSpecificData);
    return { cards: buildCodexCards(account, usage, credits) };
  } catch (error) {
    console.warn(`[Reset Cards] ${connection.provider}: ${error.message}`);
    return { cards: [], error: { ...account, message: error.message } };
  }
}

export async function getResetCards({ force = false } = {}) {
  const cached = force ? null : getCached();
  if (cached) return cached;

  const connections = (await getProviderConnections()).filter(isEligible);
  const results = await Promise.all(connections.map((c) => readAccount(c, force)));
  const cards = rankResetCards(results.flatMap((r) => r.cards));

  return setCached({
    cards,
    alertCount: countAlerts(cards),
    accountsChecked: connections.length,
    errors: results.map((r) => r.error).filter(Boolean),
    checkedAt: new Date().toISOString(),
  });
}
