import { log, error } from 'node:console';
import { verifyEvidenceBundle } from '../packages/evidence/dist/index.js';

try {
  const directory = process.argv[2];
  if (!directory)
    throw new Error(
      'Usage: pnpm evidence:verify <bundle-directory> [expected-digest]',
    );
  const { stored: _stored, ...proof } = await verifyEvidenceBundle(
    directory,
    process.argv[3],
  );
  void _stored;
  log(JSON.stringify({ outcome: 'verified', ...proof }, null, 2));
} catch (cause) {
  error(
    cause instanceof Error ? cause.message : 'Evidence verification failed',
  );
  process.exitCode = 1;
}
