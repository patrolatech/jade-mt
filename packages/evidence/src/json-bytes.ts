import canonicalize from 'canonicalize';

// RFC 8785 accepts IEEE-754 numbers, not arbitrary-precision JSON decimals.
// Reject values that JSON would silently drop/coerce and invalid Unicode.
function assertJson(value: unknown): void {
  if (value === null || typeof value === 'boolean') return;
  if (typeof value === 'string') {
    if (/[\uD800-\uDFFF]/u.test(value))
      throw new TypeError('Unpaired Unicode surrogate');
    return;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Non-finite JSON number');
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) assertJson(item);
    return;
  }
  if (
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    for (const [key, item] of Object.entries(value)) {
      assertJson(key);
      assertJson(item);
    }
    return;
  }
  throw new TypeError('Unsupported JSON value');
}

export function canonicalJsonBytes(value: unknown): Buffer {
  assertJson(value);
  const json = canonicalize(value);
  if (json === undefined)
    throw new TypeError('JSON canonicalized to undefined');
  return Buffer.from(json, 'utf8');
}

export function parseCanonicalJson(bytes: Uint8Array): unknown {
  const value: unknown = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes),
  );
  if (!canonicalJsonBytes(value).equals(bytes)) {
    throw new Error('Expected exact canonical JSON bytes');
  }
  return value;
}
