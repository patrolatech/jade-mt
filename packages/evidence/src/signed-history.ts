import assert from 'node:assert/strict';
import { sign, verify, type KeyObject } from 'node:crypto';
import { canonicalJsonBytes, parseCanonicalJson } from './json-bytes.js';
import { hashPayload } from './hash-payload.js';
import { researchMethod } from './multisource.js';

export interface Publication {
  id: string;
  purpose: 'research' | 'revocation-control';
  evidenceHash: string;
}
export function publications(id: string, evidenceHash: string): Publication[] {
  assert.match(id, /^fc02-[0-9a-f]{64}$/);
  assert.match(evidenceHash, /^[0-9a-f]{64}$/);
  return [
    { id, evidenceHash, purpose: 'research' },
    { id: 'rv02-' + id.slice(5), evidenceHash, purpose: 'revocation-control' },
  ];
}

function record(entry: Publication, previous: string | null, at: string) {
  assert.match(entry.evidenceHash, /^[0-9a-f]{64}$/);
  assert.equal(
    entry.id,
    (entry.purpose === 'research' ? 'fc02-' : 'rv02-') + entry.id.slice(5),
  );
  assert.match(entry.id, /^(?:fc02|rv02)-[a-f0-9]{64}$/);
  assert.equal(new Date(at).toISOString(), at);
  return {
    schema: 'jade-publication/1',
    id: entry.id,
    evidenceHash: entry.evidenceHash,
    purpose: entry.purpose,
    revision: previous ? 2 : 1,
    previous,
    status: previous ? 'Revoked' : 'Active',
    methodology: researchMethod,
    result: 'INCONCLUSIVE',
    at,
  } as const;
}

export function signPublication(
  entry: Publication,
  previous: Uint8Array | null,
  key: KeyObject,
) {
  assert.equal(key.asymmetricKeyType, 'ed25519');
  const statement = record(
    entry,
    previous ? hashPayload(previous) : null,
    new Date().toISOString(),
  );
  return canonicalJsonBytes({
    statement,
    signature: sign(null, canonicalJsonBytes(statement), key).toString(
      'base64',
    ),
  });
}

// The caller provides the externally trusted key and optionally a known latest
// checkpoint. A historical signature alone cannot establish freshness.
export function verifyHistory(
  chain: Uint8Array[],
  expected: Publication,
  key: KeyObject,
  head?: string,
) {
  assert.equal(key.type, 'public');
  assert.equal(key.asymmetricKeyType, 'ed25519');
  assert.ok(chain.length === 1 || chain.length === 2);
  const verified = chain.map((bytes, i) => {
    const { statement, signature } = parseCanonicalJson(bytes) as {
      statement: ReturnType<typeof record>;
      signature: string;
    };
    const s = Buffer.from(signature, 'base64');
    assert.equal(s.toString('base64'), signature);
    assert.ok(
      verify(null, canonicalJsonBytes(statement), key, s),
      'Untrusted state signature',
    );
    assert.deepEqual(
      statement,
      record(expected, i ? hashPayload(chain[i - 1]!) : null, statement.at),
      'State or history mismatch',
    );
    return statement;
  });
  if (verified.length === 2) assert.ok(verified[0]!.at <= verified[1]!.at);
  const digest = hashPayload(chain.at(-1)!);
  if (head !== undefined)
    assert.equal(digest, head, 'Different or stale checkpoint');
  return { ...verified.at(-1)!, head: digest };
}
export function verifyDocument(
  bytes: Uint8Array,
  signature: Uint8Array,
  key: KeyObject,
) {
  assert.equal(key.type, 'public');
  assert.equal(key.asymmetricKeyType, 'ed25519');
  assert.ok(
    verify(null, bytes, key, signature),
    'Untrusted manifest signature',
  );
  const manifest = parseCanonicalJson(bytes) as { execution: { id: string } };
  return publications(manifest.execution.id, hashPayload(bytes));
}
