import { describe, it, expect } from "vitest";
import { buildClaudeCards, buildCodexCards, countAlerts, rankResetCards } from "../../src/lib/resetCards/rank.js";

const NOW = Date.parse("2026-12-22T00:00:00Z");
const inDays = (n) => new Date(NOW + n * 86400000).toISOString();
const card = (id, days, extra = {}) => ({ id, expiresAt: days === null ? null : inDays(days), usableNow: true, atLimit: false, ...extra });
const account = { connectionId: "c1", provider: "codex", account: "a@example.com" };

describe("rankResetCards", () => {
  it("orders by expiry and puts cards without a date last", () => {
    const ranked = rankResetCards([card("none", null), card("late", 30), card("early", 10)], NOW);
    expect(ranked.map((c) => c.id)).toEqual(["early", "late", "none"]);
    expect(ranked.map((c) => c.order)).toEqual([1, 2, 3]);
    expect(ranked.every((c) => c.advice === "hold")).toBe(true);
  });

  it("ranks expiring-soon first, then limited accounts, then the rest", () => {
    const ranked = rankResetCards([card("rest", 5), card("limited", 20, { atLimit: true }), card("soon", 2)], NOW);
    expect(ranked.map((c) => c.id)).toEqual(["soon", "limited", "rest"]);
    expect(ranked.map((c) => c.advice)).toEqual(["use_soon", "use_now", "hold"]);
    expect(countAlerts(ranked)).toBe(2);
  });

  it("does not put a card that cannot be used yet ahead of usable ones", () => {
    const ranked = rankResetCards([card("blocked", 1, { usableNow: false }), card("limited", 20, { atLimit: true })], NOW);
    expect(ranked.map((c) => c.id)).toEqual(["limited", "blocked"]);
    expect(ranked[1].advice).toBe("expiring_blocked");
    expect(countAlerts(ranked)).toBe(2);
  });
});

describe("card builders", () => {
  it("keeps only unexpired available Codex credits", () => {
    const cards = buildCodexCards(
      account,
      { quotas: { session: { remaining: 0 } } },
      { credits: [
        { status: "available", expiresAt: inDays(5) },
        { status: "redeemed", expiresAt: inDays(5) },
        { status: "available", expiresAt: inDays(-1) },
      ] },
      NOW,
    );
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ usableNow: true, atLimit: true, expiresAt: inDays(5) });
  });

  it("marks a limit-only Claude grant usable only when its window is empty", () => {
    const grant = { id: "g1", resetsLeft: 2, endsAt: inDays(9), clears: ["five_hour"], useRequiresLimit: true, usableNow: false };
    const usage = (remaining) => ({ resetCredits: { grants: [grant] }, quotas: { "session (5h)": { remaining } } });
    expect(buildClaudeCards(account, usage(40), NOW)[0]).toMatchObject({ count: 2, usableNow: false, atLimit: false });
    expect(buildClaudeCards(account, usage(0), NOW)[0]).toMatchObject({ usableNow: true, atLimit: true });
  });

  it("drops spent, paused and expired Claude grants", () => {
    const grants = [
      { id: "used", resetsLeft: 0 },
      { id: "paused", resetsLeft: 1, paused: true },
      { id: "old", resetsLeft: 1, endsAt: inDays(-1) },
    ];
    expect(buildClaudeCards(account, { resetCredits: { grants } }, NOW)).toEqual([]);
  });
});
