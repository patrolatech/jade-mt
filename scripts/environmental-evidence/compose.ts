import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { log } from 'node:console';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  hashArtifact,
  verifyResearchBundle,
  writeResearchBundle,
  type ResearchDescription,
} from '../../packages/evidence/dist/index.js';

const base = '.data/research/forest-conversion';
const pilot = '.data/research/dataset-env-v1';
const study = base + '/v1';
const assessment = base + '/validation-v1';
const experiment =
  'packages/environmental-oracle/experiments/forest-conversion';
const run = study + '/runs/study-pVL7YB';
const path = process.argv[2];
assert.ok(path, 'Pass a new private release directory');
process.umask(0o077);
await mkdir(path, { mode: 0o700 });
const names = new Set<string>();
const pinned = new Map<string, string>();
function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
}
async function indexed(
  file: string,
  prefix: string,
  scope: string,
  expected?: string,
) {
  const bytes = await readFile(file);
  if (expected)
    assert.equal(
      await hashArtifact(file),
      expected,
      'Different historical inventory',
    );
  names.add(file);
  for (const line of bytes.toString('utf8').trimEnd().split('\n')) {
    const parsed = /^([a-f0-9]{64}) {2}([.a-zA-Z0-9_/-]+)$/.exec(line);
    assert.ok(parsed);
    const [, digest, key] = parsed;
    assert.ok(key && !key.split('/').includes('..'));
    const artifact = prefix + key;
    assert.ok(artifact.startsWith(scope));
    // The original compressed ZIP is sufficient to reconstruct the large GPKG.
    if (artifact === study + '/marco_biome_amazonia_v20261119.gpkg') continue;
    assert.equal(pinned.get(artifact) ?? digest, digest);
    pinned.set(artifact, digest!);
    names.add(artifact);
  }
}
await indexed(
  experiment + '/v1/inputs.sha256',
  '',
  '.data/research/',
  '53c4c02068576fbc9e4b9d649dc4b85d6cccfe1aee4fca2e6269f02bbe7412d4',
);
await indexed(
  assessment + '/validation-inputs.sha256',
  '',
  assessment + '/',
  'c4dd4a537dc6fb8d106098df3996a9bd1d6ba030409fd996fb816d6b1320d17f',
);
await indexed(
  study + '/metadata.sha256',
  study + '/',
  study + '/',
  '23d9a273c7d9a116c9a08b76b76c3dabc67a11e0ef2f03145c16322f303b2dd3',
);
for (const name of ['study-pVL7YB', 'study-2dp66a']) {
  const folder = study + '/runs/' + name + '/';
  await indexed(
    experiment + '/v1/replay.sha256',
    folder,
    folder,
    '6faf48a5b325297ec860a4c82c9ab4b4822e2cabfc90b14b13c84725c3c51218',
  );
  names.add(folder + 'run.json');
  names.add(folder + 'metrics.csv');
}
for (const area of [
  'profiles',
  'inventory/R01',
  'inventory/R01b',
  'inventory/R02',
  'inventory/R03',
]) {
  const folder = pilot + '/' + area;
  for (const item of await readdir(folder, { withFileTypes: true })) {
    if (item.isFile() && /^[a-z0-9_.-]+\.(json|xml)$/i.test(item.name))
      names.add(join(folder, item.name));
  }
}
const revision = git(
  'ls-files',
  '--cached',
  '--others',
  '--exclude-standard',
  '-z',
  '--',
  'apps/api',
  'packages',
  'contracts/jade-attestation',
  'scripts',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'tsconfig.tools.json',
  'vitest.config.ts',
  'vitest.integration.config.ts',
  'eslint.config.js',
  'Cargo.lock',
  'Cargo.toml',
  'docs/examples/validation-input-sinop.json',
  'docs/examples/validation-input-mt-grid.json',
  'docs/examples/validation-input-mt-north.json',
  'docs/research/forest-conversion-poc.md',
  'docs/research/forest-conversion-validation.md',
  'docs/research/environmental-validation-protocol.md',
  'docs/research/environmental-dataset-v1.md',
  'docs/research/environmental-data-adequacy.md',
  'docs/methodology/JADE-ENV-0.2-proposal.md',
)
  .split('\0')
  .filter(Boolean);
for (const name of revision) {
  assert.ok(
    !/(^|\/)\.|identity|\.pem$|\.key$/i.test(name),
    'Unexpected private path',
  );
  assert.ok(
    !/\bS[A-Z2-7]{55}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(
      await readFile(name, 'utf8'),
    ),
    'Check revision for private data',
  );
  names.add(name);
}
names.add('target/wasm32v1-none/release/jade_attestation.wasm');
const record = JSON.parse(await readFile(run + '/run.json', 'utf8'));
const description: ResearchDescription = {
  study: 'forest-conversion/v1',
  caseId: 'H04',
  casePath: run + '/H04.json',
  runPath: run + '/run.json',
  completedAt: record.completedAt,
  rules: 'docs/methodology/JADE-ENV-0.2-proposal.md',
  revision: {
    base: git('rev-parse', 'HEAD'),
    dirty: Boolean(git('status', '--porcelain')),
    lockfile: 'pnpm-lock.yaml',
    runtime: record.node + ' / ' + record.postgis,
  },
  sources: [
    {
      name: 'PRODES',
      version: null,
      reference: pilot + '/profiles/prodes-metadata.xml',
    },
    {
      name: 'DETER',
      version: null,
      reference: pilot + '/profiles/deter-metadata.xml',
    },
    {
      name: 'Marco UE',
      version: 'Amazonia v20261119',
      reference: study + '/marco.zip',
    },
    { name: 'JRC GFC2020', version: 'v4', reference: study + '/jrc/R01.json' },
    {
      name: 'MapBiomas',
      version: 'mapbiomas-v11',
      reference: experiment + '/v1/points.csv',
    },
    {
      name: 'Sentinel-2 L2A',
      version: 'per-scene',
      reference: experiment + '/v1/scenes.csv',
    },
    {
      name: 'Landsat 8/9',
      version: 'C2 L2',
      reference: assessment + '/frames.json',
    },
    {
      name: 'Sentinel-1 RTC',
      version: 'per-scene',
      reference: assessment + '/radar.json',
    },
    {
      name: 'TerraClass / LAPIG',
      version: null,
      reference: assessment + '/wlts.json',
    },
  ],
  observations: [
    'H04: PRODES d2024 and historical suppression mask m2020 overlap.',
    'The subsequent review is supplementary and did not alter the original C5 findings.',
  ],
  limitations: [
    'No independently adjudicated reference or proven conversion date.',
    'No documented production, commercial lot or legal assessment.',
    'The same sensors and mapping inputs may recur across sources.',
    'Archive integrity does not establish environmental truth.',
  ],
};
const t = performance.now();
const location = join(path, 'bundle');
const result = await writeResearchBundle(location, process.cwd(), description, [
  ...names,
]);
const composed = performance.now();
const inventory = JSON.parse(
  await readFile(join(location, 'bundle-files.json'), 'utf8'),
);
for (const [name, digest] of pinned)
  assert.equal(
    inventory['workspace/' + name].sha256,
    digest,
    'Historical mismatch ' + name,
  );
const proof = await verifyResearchBundle(location, result.evidenceHash);
const report = {
  at: new Date().toISOString(),
  packageMs: composed - t,
  verifiedMs: performance.now() - composed,
  commit: description.revision.base,
  execution: proof.manifest.execution.id,
  evidenceHash: proof.evidenceHash,
  files: proof.count,
  bytes: proof.volume,
  inventory: proof.manifest.evidenceUri,
};
await writeFile(
  join(path, 'composition.json'),
  JSON.stringify(report, null, 2) + '\n',
  { flag: 'wx' },
);
log(report);
