import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { log, error } from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { replayDemo } from './demo-oracle.js';
import { verifyEvidenceBundle } from '../packages/evidence/dist/index.js';

const directory = resolve(
  process.env.JADE_DEMO_DIR ??
    `.data/demo/${new Date().toISOString().replaceAll(':', '-')}-${randomUUID().slice(0, 8)}`,
);
await mkdir(directory, { recursive: true });
const receipt: Record<string, unknown> = {
  codeSha: execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim(),
  workingTreeDirty:
    execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim()
      .length > 0,
  methodologyVersion: 'JADE-ENV-0.1',
  methodologyStatus: 'draft',
  validationResult: 'INCONCLUSIVE',
  attestationSemantics:
    'Experimental evidence registration; not environmental certification',
};
let step = 'local-dependencies';
try {
  const args = process.argv.slice(2);
  assert.ok(
    args.every((arg) => arg === '--offline'),
    'Only --offline is supported',
  );
  // Set one explicit local URL for both migrations and the replay process.
  process.env.DATABASE_URL ??= 'postgresql://jade:jade_dev@127.0.0.1:5432/jade';
  assert.ok(
    ['127.0.0.1', 'localhost', '[::1]'].includes(
      new URL(process.env.DATABASE_URL).hostname,
    ),
    'Demo requires local PostGIS',
  );
  const files = execFileSync(
    'git',
    [
      'ls-files',
      '--cached',
      '--others',
      '--exclude-standard',
      '-z',
      '--',
      'packages',
      'apps/api',
      'scripts',
      'contracts',
      'Cargo.toml',
      'Cargo.lock',
      'package.json',
      'pnpm-lock.yaml',
      'tsconfig.base.json',
    ],
    { encoding: 'utf8' },
  )
    .split('\0')
    .filter(Boolean)
    .sort();
  const code = createHash('sha256');
  for (const file of files)
    code
      .update(file)
      .update('\0')
      .update(await readFile(file))
      .update('\0');
  receipt.codeContentHash = code.digest('hex');
  execFileSync('docker', ['compose', 'up', '-d', '--wait'], {
    stdio: 'inherit',
  });
  execFileSync('pnpm', ['db:migrate'], { stdio: 'inherit' });
  step = 'oracle-replay';
  const bundleDirectory = join(directory, 'bundle');
  const { stored, ...proof } = await replayDemo(bundleDirectory);
  Object.assign(receipt, proof, {
    bundleDirectory,
    processingVersion: stored.processingVersion,
  });
  log(
    JSON.stringify({
      step,
      validationId: proof.validationId,
      manifestHash: proof.manifestHash,
      result: stored.result!.status,
    }),
  );
  if (!process.argv.includes('--offline')) {
    step = 'contract-build';
    execFileSync(
      'cargo',
      [
        'build',
        '--locked',
        '--release',
        '--target',
        'wasm32v1-none',
        '-p',
        'jade-attestation',
      ],
      { stdio: 'inherit' },
    );
    step = 'testnet';
    const { runTestnetDemo } =
      await import('../packages/stellar/dist/index.js');
    Object.assign(
      receipt,
      await runTestnetDemo({
        validationId: proof.validationId,
        evidenceHash: proof.evidenceHash,
        wasm: await readFile(
          'target/wasm32v1-none/release/jade_attestation.wasm',
        ),
        onProgress: async (progress) => {
          Object.assign(receipt, progress);
          await writeFile(
            join(directory, 'progress.json'),
            JSON.stringify(receipt, null, 2) + '\n',
          );
        },
      }),
    );
    step = 'final-offline-verification';
    const verified = await verifyEvidenceBundle(
      bundleDirectory,
      String(receipt.readbackDigest),
    );
    assert.equal(verified.evidenceHash, receipt.readbackDigest);
    Object.assign(receipt, {
      digestMatch: true,
      offlineVerification: 'passed',
      outcome: 'TESTNET CONFIRMED',
    });
  } else {
    Object.assign(receipt, {
      offlineVerification: 'passed',
      outcome: 'OFFLINE VERIFIED; TESTNET NOT EXECUTED',
    });
  }
} catch (cause) {
  const message = (cause instanceof Error ? cause.message : String(cause))
    .replace(/S[A-Z2-7]{55}/g, '[REDACTED]')
    .replace(/(https?:\/\/)[^\s/@]+:[^\s/@]+@/g, '$1[REDACTED]@');
  Object.assign(receipt, {
    outcome: 'TESTNET NOT CONFIRMED',
    failingStep: step,
    error: message,
    command: `pnpm demo:testnet${process.argv.includes('--offline') ? ' --offline' : ''}`,
  });
  error(message);
  process.exitCode = 1;
} finally {
  const path = join(directory, 'receipt.json');
  await writeFile(path, JSON.stringify(receipt, null, 2) + '\n', {
    flag: 'wx',
  });
  log(JSON.stringify({ ...receipt, receipt: path }, null, 2));
}
