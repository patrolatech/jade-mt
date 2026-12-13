import assert from 'node:assert/strict';
import { constants } from 'node:fs';
import {
  copyFile,
  lstat,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isPolygonGeometry } from '@jade/schemas';
import { canonicalJsonBytes, parseCanonicalJson } from './json-bytes.js';
import { hashPayload, hashArtifact } from './hash-payload.js';
import { hashGeometry } from './hash-geometry.js';

export const researchMethod = 'JADE-ENV-0.2-DRAFT';
export interface ResearchDescription {
  study: string;
  caseId: string;
  completedAt: string;
  casePath: string;
  runPath: string;
  rules: string;
  sources: { name: string; version: string | null; reference: string }[];
  revision: { base: string; dirty: boolean; lockfile: string; runtime: string };
  observations: string[];
  limitations: string[];
}
interface Entry {
  sha256: string;
  bytes: number;
}
type Inventory = Record<string, Entry>;
const hex = /^[a-f0-9]{64}$/;

function checkName(name: string) {
  assert.ok(
    name.length > 0 &&
      name
        .split('/')
        .every((v) => /^[A-Za-z0-9._-]+$/.test(v) && v !== '.' && v !== '..'),
    'Invalid artifact path',
  );
}
async function regular(path: string) {
  const info = await lstat(path);
  assert.ok(info.isFile(), 'Expected regular file');
  return info;
}
async function list(dir: string, prefix = ''): Promise<string[]> {
  assert.ok((await lstat(dir)).isDirectory(), 'Expected real directory');
  const names: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const key = prefix + e.name;
    checkName(key);
    if (e.isDirectory()) {
      const children = await list(join(dir, e.name), key + '/');
      assert.ok(children.length, 'Unexpected empty directory');
      names.push(...children);
    } else {
      assert.ok(e.isFile(), 'Symlink or special file in package');
      names.push(key);
    }
  }
  return names.sort();
}
function nonempty(v: unknown): asserts v is string {
  assert.ok(
    typeof v === 'string' && v.trim().length > 0,
    'Missing research metadata',
  );
}

async function project(bundle: string, inventory: Inventory) {
  const description = parseCanonicalJson(
    await readFile(join(bundle, 'study.json')),
  ) as ResearchDescription;
  function reference(path: string) {
    checkName(path);
    const file = inventory['workspace/' + path];
    assert.ok(file, 'Unbound artifact: ' + path);
    return file.sha256;
  }
  const load = async (path: string) => {
    reference(path);
    return JSON.parse(await readFile(join(bundle, 'workspace', path), 'utf8'));
  };
  const {
    caseId,
    casePath,
    runPath,
    completedAt,
    sources,
    limitations,
    observations,
    study,
    rules,
    revision,
  } = description;
  nonempty(study);
  assert.match(caseId, /^H[0-9]{2}$/);
  assert.match(revision.base, /^[a-f0-9]{40}$/);
  assert.equal(typeof revision.dirty, 'boolean');
  nonempty(revision.runtime);
  assert.ok(Array.isArray(sources) && sources.length > 0);
  assert.equal(new Set(sources.map((s) => s.name)).size, sources.length);
  for (const s of sources) {
    nonempty(s.name);
    if (s.version !== null) nonempty(s.version);
    reference(s.reference);
  }
  for (const notes of [limitations, observations]) {
    assert.ok(Array.isArray(notes) && notes.length > 0);
    notes.forEach(nonempty);
  }
  const d = await load(casePath);
  const run = await load(runPath);
  assert.equal(run.completedAt, completedAt);
  assert.ok(Number.isFinite(Date.parse(completedAt)));
  assert.equal(d.item.id, caseId);
  const geometry = d.vectors.geometry;
  assert.ok(isPolygonGeometry(geometry));
  const summary = d.summary.at(-1);
  assert.equal(summary.stage, 'C5');
  assert.equal(summary.unit, 'INCONCLUSIVE');
  assert.equal(summary.lot, null);
  assert.equal(summary.candidate, 'unresolved');
  assert.equal(summary.coverage, 'unknown');
  assert.equal(summary.productionPeriod, null);
  assert.ok(
    Array.isArray(summary.conflicts) && Array.isArray(summary.questions),
  );
  const rawCaseDigest = reference(casePath);
  const id =
    'fc02-' +
    hashPayload(
      canonicalJsonBytes({ study, caseId, completedAt, rawCaseDigest }),
    );
  return {
    schema: 'jade-evidence/0.2',
    profile: 'forest-conversion-research/1',
    execution: {
      kind: 'offline-study',
      id,
      study,
      caseId,
      completedAt,
      recordHash: rawCaseDigest,
      runHash: reference(runPath),
    },
    apiValidationId: null,
    methodology: {
      id: 'JADE-ENV',
      version: '0.2',
      status: 'draft',
      rulesHash: reference(rules),
    },
    input: {
      geometryHash: hashGeometry(geometry),
      cutoffDate: '2020-12-31',
      productionPeriod: null,
      commodity: null,
    },
    revision: { ...revision, lockfileHash: reference(revision.lockfile) },
    sources,
    observations,
    limitations,
    conflicts: summary.conflicts,
    questions: summary.questions,
    coverage: summary.coverage,
    candidate: summary.candidate,
    lot: null,
    referenceReview: 'pending',
    result: 'INCONCLUSIVE',
    evidenceUri: 'urn:sha256:' + hashPayload(canonicalJsonBytes(inventory)),
  } as const;
}

export async function writeResearchBundle(
  directory: string,
  workspace: string,
  description: ResearchDescription,
  paths: string[],
) {
  await mkdir(directory, { mode: 0o700 });
  const files: Inventory = {};
  const metadata = canonicalJsonBytes(description);
  await writeFile(join(directory, 'study.json'), metadata, {
    flag: 'wx',
    mode: 0o600,
  });
  files['study.json'] = {
    sha256: hashPayload(metadata),
    bytes: metadata.length,
  };
  for (const path of [...paths].sort()) {
    checkName(path);
    const relative = 'workspace/' + path;
    assert.ok(!files[relative], 'Duplicate artifact');
    const src = join(workspace, path),
      dst = join(directory, relative);
    await regular(src);
    await mkdir(dirname(dst), { recursive: true, mode: 0o700 });
    await copyFile(
      src,
      dst,
      constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
    );
    files[relative] = {
      sha256: await hashArtifact(dst),
      bytes: (await regular(dst)).size,
    };
  }
  const manifest = await project(directory, files);
  const bytes = canonicalJsonBytes(manifest);
  const evidenceHash = hashPayload(bytes);
  for (const [name, content] of [
    ['bundle-files.json', canonicalJsonBytes(files)],
    ['evidence-manifest.json', bytes],
    ['manifest.sha256', evidenceHash + '\n'],
  ] as const)
    await writeFile(join(directory, name), content, {
      flag: 'wx',
      mode: 0o600,
    });
  return { manifest, evidenceHash, count: paths.length + 1 };
}

// Requires a public commitment or the digest of a separately authenticated document.
// No credential or network lookup is needed to verify the local package.
export async function verifyResearchBundle(
  directory: string,
  expected: string,
) {
  assert.match(expected, hex, 'Independent commitment required');
  const names = await list(directory);
  const bytes = await readFile(join(directory, 'evidence-manifest.json'));
  const evidenceHash = hashPayload(bytes);
  assert.equal(evidenceHash, expected, 'External commitment mismatch');
  const manifest = parseCanonicalJson(bytes) as { evidenceUri?: string };
  assert.equal(
    await readFile(join(directory, 'manifest.sha256'), 'utf8'),
    evidenceHash + '\n',
    'Invalid digest marker',
  );
  const indexBytes = await readFile(join(directory, 'bundle-files.json'));
  assert.equal(
    manifest.evidenceUri,
    'urn:sha256:' + hashPayload(indexBytes),
    'Inventory commitment mismatch',
  );
  const inventory = parseCanonicalJson(indexBytes) as Inventory;
  assert.ok(
    inventory && typeof inventory === 'object' && !Array.isArray(inventory),
  );
  const keys = Object.keys(inventory);
  assert.deepEqual(
    names,
    [
      ...keys,
      'evidence-manifest.json',
      'bundle-files.json',
      'manifest.sha256',
    ].sort(),
    'File set mismatch',
  );
  assert.ok(Object.hasOwn(inventory, 'study.json'));
  let volume = 0;
  for (const name of keys) {
    checkName(name);
    assert.ok(name === 'study.json' || name.startsWith('workspace/'));
    const file = join(directory, name),
      entry = inventory[name]!;
    assert.deepEqual(Object.keys(entry).sort(), ['bytes', 'sha256']);
    assert.match(entry.sha256, hex);
    const size = (await regular(file)).size;
    assert.equal(size, entry.bytes, 'Artifact length mismatch: ' + name);
    assert.equal(
      await hashArtifact(file),
      entry.sha256,
      'Artifact hash mismatch: ' + name,
    );
    volume += size;
  }
  const rebuilt = await project(directory, inventory);
  assert.ok(
    canonicalJsonBytes(rebuilt).equals(bytes),
    'Manifest reconstruction mismatch',
  );
  return { manifest: rebuilt, evidenceHash, count: keys.length, volume };
}
