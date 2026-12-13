import { expect, it } from 'vitest';
import { LEDGERS_PER_DAY as day, renewalPolicy } from './ttl-policy.js';

it('has a weekly cadence, 30-day threshold and strict 23-day delay bound', () => {
  const policy = renewalPolicy(6_311_999);
  expect(policy).toEqual({
    target: 365 * day,
    threshold: 30 * day,
    interval: 7 * day,
    maxOperationalDelay: 23 * day - 1,
  });
  expect(3 * policy.interval).toBeLessThan(policy.threshold);
  expect(policy.interval + policy.maxOperationalDelay).toBeLessThan(
    policy.threshold,
  );
  expect(policy.interval + policy.maxOperationalDelay + 1).toBe(
    policy.threshold,
  );
});

it('adapts cadence and threshold to smaller environments and rejects unusable limits', () => {
  expect(renewalPolicy(399)).toEqual({
    target: 399,
    threshold: 99,
    interval: 24,
    maxOperationalDelay: 74,
  });
  for (const max of [0, 15, NaN, Infinity, 10.5])
    expect(() => renewalPolicy(max)).toThrow();
});
