import assert from 'node:assert/strict';
import { log } from 'node:console';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { verifyResearchBundle } from '../../packages/evidence/dist/index.js';
import { publicationState, writeSigned } from './repository.js';

process.umask(0o077);
const [action, directory, expected, key, head] = process.argv.slice(2);
assert.ok(
  directory && expected,
  'sign|verify DIRECTORY EXTERNAL_SHA256 [TRUSTED_PUBLIC_KEY_HEX] [CONTROL_HEAD]',
);
if (action === 'sign') {
  const report = await writeSigned(directory, expected);
  await writeFile(
    join(directory, 'issuance.json'),
    JSON.stringify(report, null, 2) + '\n',
    { flag: 'wx' },
  );
  log(report);
} else {
  assert.equal(action, 'verify');
  const start = performance.now();
  const proof = await verifyResearchBundle(join(directory, 'bundle'), expected);
  const bundleMs = performance.now() - start;
  const state = key
    ? await publicationState(directory, key, expected, head)
    : null;
  log(
    JSON.stringify(
      {
        verified: proof,
        signatureAndHistory: state?.heads ?? 'not checked',
        bundleMs,
        totalMs: performance.now() - start,
      },
      null,
      2,
    ),
  );
}
