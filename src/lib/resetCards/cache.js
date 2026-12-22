// Short-lived cache so the sidebar badge does not hit provider usage APIs on every page load.
const TTL_MS = 5 * 60 * 1000;

let entry = null;

export function getCached() {
  return entry && entry.expiresAt > Date.now() ? entry.value : null;
}

export function setCached(value) {
  entry = { value, expiresAt: Date.now() + TTL_MS };
  return value;
}

// Call after a card is spent so it stops being listed
export function invalidateResetCards() {
  entry = null;
}
