import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';

// One SHA-256 per retrieved page, before decoding/parsing. Callers retain
// page boundaries and order in receipts; never concatenate paginated bodies.
export function hashPayload(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

// Identical byte contract, bounded memory for large archived products.
export async function hashArtifact(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}
