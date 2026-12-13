// Offline by design. No network acquisition, issuer key or Stellar transaction.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { log } from 'node:console';
import { constants } from 'node:fs';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import {
  hashArtifact,
  verifyEvidenceBundle,
  verifyResearchBundle,
  writeResearchBundle,
} from '../packages/evidence/dist/index.js';

const [action, archive] = process.argv.slice(2);
process.umask(0o077);
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const spec = await json('docs/research/research-artifact.json');
const release = '.data/release-reproduction';
const original = join(release, 'delivery');
const bundle = join(original, 'bundle');
const study = '.data/research/forest-conversion/v1';
const extra = '.data/research/forest-conversion/validation-v1';
const pilot = 'packages/environmental-oracle/experiments';
const p = join(pilot, 'forest-conversion'),
  v = join(p, 'validation');
const run = (program, ...args) =>
  execFileSync(process.execPath, [program, ...args], { stdio: 'inherit' });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const verify = async ({ path, bytes, sha256 }) => {
  const info = await lstat(path);
  assert.ok(
    info.isFile() && info.size === bytes,
    'Missing, nonregular or unexpected size: ' + path,
  );
  assert.equal(await hashArtifact(path), sha256, 'Unexpected digest: ' + path);
};

async function inventory(file, root = '.') {
  const lines = (await readFile(file, 'utf8')).trimEnd().split('\n');
  for (const line of lines) {
    const match = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
    assert.ok(match, 'Bad inventory entry');
    const [, hash, path] = match;
    assert.equal(
      await hashArtifact(join(root, path)),
      hash,
      'Mismatch: ' + path,
    );
  }
  log('Verified', file, lines.length);
}

async function extract(label, where) {
  assert.ok(archive, 'Pass the authorized TAR path');
  const entry = spec.localOnly.find((x) => x.path.endsWith('/' + label));
  assert.ok(entry);
  await verify({ ...entry, path: archive });
  await mkdir(release, { recursive: true });
  await mkdir(where);
  execFileSync('tar', ['-xf', resolve(archive), '-C', where], {
    stdio: 'inherit',
  });
}

async function signed() {
  const proof = await verifyResearchBundle(bundle, spec.h04.hash);
  assert.equal(proof.count, spec.h04.expectedFiles);
  assert.equal(proof.volume, spec.h04.payloadBytes);
  assert.equal(proof.manifest.execution.id, spec.testnet.main);
  assert.equal(proof.manifest.evidenceUri, 'urn:sha256:' + spec.h04.indexHash);
  assert.equal(proof.manifest.apiValidationId, null);
  // Same public-key and history verification as the original distribution.
  run(
    '--import',
    'tsx',
    'scripts/environmental-evidence/offline.ts',
    'verify',
    original,
    spec.h04.hash,
    spec.h04.issuerPublicKey,
    spec.h04.controlHead,
  );
  return proof;
}

async function checkSource() {
  assert.equal(
    git('rev-parse', spec.source.codeCommit + '^{tree}'),
    spec.source.codeTree,
  );
  git('merge-base', '--is-ancestor', spec.source.codeCommit, 'HEAD');
  for (const item of spec.git) await verify(item);
  for (const set of [join(pilot, 'v1'), p, v])
    await inventory(join(set, 'SHA256SUMS'));
  const historical = join(pilot, 'v1/processing.sha256');
  const differences = [];
  for (const line of (await readFile(historical, 'utf8')).trim().split('\n')) {
    const [expected, name] = line.split('  ');
    if ((await hashArtifact(name)) !== expected) differences.push(name);
  }
  assert.deepEqual(
    differences.sort(),
    [...spec.pilot.originalProcessingDifferences].sort(),
  );
  const receipts = await json(
    'docs/research/environmental-attestation/observations.json',
  );
  for (const { action, ledger, hash } of spec.testnet.transactions) {
    const { transaction, readback, config } =
      receipts['testnet/' + action + '.receipt.json'];
    assert.equal(transaction.status, 'SUCCESS');
    assert.equal(transaction.ledger, ledger);
    assert.equal(transaction.transactionHash, hash);
    assert.equal(config.contractId, spec.testnet.contract);
    assert.equal(config.expectedWasmHash, spec.testnet.wasmSha256);
    assert.equal(
      readback.value.validationId,
      action === 'research' ? spec.testnet.main : spec.testnet.control,
    );
    assert.equal(
      readback.value.status,
      action === 'revoke' ? 'Revoked' : 'Active',
    );
    assert.equal(readback.value.evidenceHash, spec.h04.hash);
    assert.equal(readback.value.result, 'INCONCLUSIVE');
  }
  log('Local checks only. Historical code differences:', differences);
}

await checkSource();
switch (action) {
  case 'audit':
    break;
  case 'legacy': {
    const legacy = join(release, 'legacy');
    await extract(spec.compatibility.legacyArchive, legacy);
    const result = await verifyEvidenceBundle(
      join(legacy, 'bundle'),
      spec.compatibility.evidenceHash,
    );
    log('0.1 verified', result.evidenceHash);
    break;
  }
  case 'restore': {
    const names = await readdir('.data').catch((e) => {
      if (e.code === 'ENOENT') return [];
      throw e;
    });
    assert.ok(
      !names.includes('research'),
      'Use a new clone. Existing research data will not be replaced.',
    );
    await extract(spec.h04.releaseArchive, original);
    await signed();
    await cp(join(bundle, 'workspace/.data/research'), '.data/research', {
      recursive: true,
      force: false,
      errorOnExist: true,
      mode: constants.COPYFILE_FICLONE,
    });
    execFileSync('unzip', ['-n', join(study, 'marco.zip'), '-d', study], {
      stdio: 'inherit',
    });
    for (const entry of spec.inH04) await verify(entry);
    await inventory(join(p, 'v1/inputs.sha256'));
    await inventory(join(extra, 'validation-inputs.sha256'));
    await inventory(join(study, 'metadata.sha256'), study);
    run(join(pilot, 'run.mjs'), 'verify');
    break;
  }
  case 'recompose': {
    await signed();
    const contents = await json(join(bundle, 'bundle-files.json'));
    const paths = Object.keys(contents)
      .filter((x) => x.startsWith('workspace/'))
      .map((x) => x.slice('workspace/'.length));
    const fresh = join(await mkdtemp(join(release, 'rebuilt-')), 'bundle');
    const result = await writeResearchBundle(
      fresh,
      join(bundle, 'workspace'),
      await json(join(bundle, 'study.json')),
      paths,
    );
    assert.equal(result.evidenceHash, spec.h04.hash);
    for (const name of [
      'study.json',
      'bundle-files.json',
      'evidence-manifest.json',
      'manifest.sha256',
    ])
      assert.deepEqual(
        await readFile(join(bundle, name)),
        await readFile(join(fresh, name)),
      );
    await verifyResearchBundle(fresh, spec.h04.hash);
    log('Recomposed exact historical commitment', fresh, result.evidenceHash);
    break;
  }
  case 'replay': {
    const url = process.env.DATABASE_URL;
    assert.ok(
      url &&
        ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname),
      'Use a disposable local PostGIS database',
    );
    const runs = join(study, 'runs'),
      before = new Set(await readdir(runs));
    run(join(pilot, 'run.mjs'), 'all');
    for (const stage of ['inspect', 'jrc', 'study'])
      run(join(p, stage + '.mjs'));
    const added = (await readdir(runs)).filter((name) => !before.has(name));
    assert.equal(added.length, 1);
    const fresh = join(runs, added[0]);
    await inventory(join(p, 'v1/replay.sha256'), fresh);
    const rows = await json(join(fresh, 'summary.json'));
    assert.equal(rows.length, spec.experiment.cases);
    assert.deepEqual(
      Object.fromEntries(
        rows.filter((x) => x.review).map((x) => [x.id, x.review]),
      ),
      spec.experiment.priorityPattern,
    );
    for (const stage of [
      'locations',
      'overlay',
      'early',
      'landsat',
      'radar',
      'sentinel-extra',
      'terraclass',
      'evaluate',
      'continuity',
      'ablation',
      'plates',
      'inventory',
    ]) {
      if (stage === 'early') run(join(v, 'landsat.mjs'), '--early');
      else run(join(v, stage + '.mjs'));
    }
    for (const table of [
      'events',
      'pairs',
      'rejected',
      'sampling',
      'sampling-scl',
      'additional-use',
      'timeseries',
      'ablation',
    ]) {
      const name = table + '.csv';
      assert.equal(
        await hashArtifact(join(extra, name)),
        await hashArtifact(join(v, 'results', name)),
        name,
      );
    }
    await verify(
      spec.inH04.find((f) => f.path.endsWith('validation-inputs.sha256')),
    );
    log('Verified new replay, H03/H08 counts and eight tables:', fresh);
    break;
  }
  default:
    throw Error(
      'Expected audit, restore <H04 TAR>, legacy <0.1 TAR>, recompose or replay',
    );
}
