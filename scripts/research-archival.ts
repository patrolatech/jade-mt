import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { log, error } from 'node:console';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { runLocalArchivalExperiment } from '../packages/stellar/dist/archival-experiment.js';

const directory = resolve('.data/archival', randomUUID());
await mkdir(directory, { recursive: true });
const path = join(directory, 'receipt.json');
try {
  execFileSync(
    'docker',
    ['compose', '-f', 'infra/stellar-archival/compose.yaml', 'up', '-d'],
    { stdio: 'inherit' },
  );
  execFileSync(
    'cargo',
    [
      'build',
      '--locked',
      '--release',
      '--target',
      'wasm32v1-none',
      '--target-dir',
      '.data/archival-target',
      '-p',
      'jade-attestation',
      '--features',
      'archival-experiment',
    ],
    { stdio: 'inherit' },
  );
  const result = await runLocalArchivalExperiment(
    await readFile(
      '.data/archival-target/wasm32v1-none/release/jade_attestation.wasm',
    ),
    async (data) => {
      await writeFile(path, JSON.stringify(data, null, 2) + '\n');
      log(JSON.stringify({ step: data.step ?? data.outcome, receipt: path }));
    },
  );
  log(JSON.stringify(result, null, 2));
} catch (cause) {
  error(cause instanceof Error ? cause.message : String(cause));
  process.exitCode = 1;
}
