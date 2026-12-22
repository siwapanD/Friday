import { getResetCards } from "@/lib/resetCards/collect.js";

export const dynamic = "force-dynamic";

/**
 * GET /api/usage/reset-cards - every unspent reset card, ordered by which to use first
 */
export async function GET(request) {
  try {
    const force = new URL(request.url).searchParams.get("force") === "1";
    return Response.json(await getResetCards({ force }));
  } catch (error) {
    console.warn(`[Reset Cards] ${error.message}`);
    return Response.json({ error: "Failed to load reset cards" }, { status: 500 });
  }
}
