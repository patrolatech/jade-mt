export const LEDGERS_PER_DAY = 17_280;

// maxTtl is the host's remaining TTL cap (network maxEntryTTL minus one).
export function renewalPolicy(maxTtl: number) {
  if (!Number.isSafeInteger(maxTtl) || maxTtl < 16)
    throw new Error('Unsupported TTL cap');
  const target = Math.min(365 * LEDGERS_PER_DAY, maxTtl);
  const threshold = Math.min(30 * LEDGERS_PER_DAY, Math.floor(target / 4));
  const interval = Math.min(7 * LEDGERS_PER_DAY, Math.floor(threshold / 4));
  return {
    target,
    threshold,
    interval,
    maxOperationalDelay: threshold - interval - 1,
  };
}
