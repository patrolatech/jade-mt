# Reproducible experimental Testnet evidence demo

This registers a commitment to a persisted **draft, INCONCLUSIVE** JADE-ENV-0.1
execution. It does not certify environmental compliance or EUDR eligibility.
Only identifiers, a digest, methodology, result and validator enter the contract.

## Advisor demonstration (3–5 minutes after dependencies are installed)

Prerequisites: Node 24, pnpm 10.34.5, Docker running, Rust 1.91+ and the
`wasm32v1-none` target. Install dependencies with `pnpm install --frozen-lockfile`.
Run from the repository root:

```bash
pnpm demo:testnet
```

The command starts the existing PostGIS service, applies existing migrations,
replays two committed synthetic WFS-shaped pages using the real oracle and
PostGIS geometry repository, persists the result, and retrieves it through GET
and the repository. No WFS server is contacted. It then builds/verifies the bundle,
builds the existing contract, verifies Testnet, simulates, signs, submits, polls,
reads back and rechecks the exact bundle against the recorded digest.

Expected output: a real `validationId`, `INCONCLUSIVE`, `transactionStatus: SUCCESS`,
a transaction hash and ledger, `digestMatch: true`, and `TESTNET CONFIRMED`.
An outcome is never reported as confirmed from simulation alone. Allow extra time
for the first Rust build, account funding and contract deployment.

The last JSON object gives the bundle directory and sanitized receipt path. Use
those exact paths (replace the placeholders below):

```bash
pnpm evidence:verify .data/demo/RUN/bundle EXPECTED_MANIFEST_HASH
pnpm smoke:testnet .data/demo/RUN/receipt.json
```

The first command is entirely offline and exits nonzero on a mismatch. The second
independently checks the historical transaction's success, ledger, exact contract
invocation and current readback through RPC. Its output explicitly says
`HISTORICAL TRANSACTION REVERIFIED`; it does not claim a new emission.
RPC transaction retention and Testnet resets can limit later verification.

To demonstrate tamper detection without changing the original evidence:

```bash
cp -R .data/demo/RUN/bundle /tmp/jade-tamper-demo
printf ' ' >> /tmp/jade-tamper-demo/geometry.json
pnpm evidence:verify /tmp/jade-tamper-demo EXPECTED_MANIFEST_HASH
```

Expected: nonzero exit and an artifact hash mismatch. Use a fresh destination
for each copy. `pnpm demo:testnet --offline` performs only the PostGIS/evidence
portion and explicitly reports that Testnet was not executed.

## Determinism and bundle layout

`packages/evidence` owns composition and verification. The input is one completed
`StoredValidation`, retrieved after commit, plus the original archived page bytes.
Recomposing that same execution produces identical bytes. A new replay has a new
UUID and actual timestamps and consequently a different commitment.

- `validation.json`: complete persisted execution, including input, metadata and receipts.
- `geometry.json`, `validation-result.json`, `receipts.json`: exact canonical projections.
- `sources/<payloadHash>.json`: original bytes, including any BOM or whitespace.
- `bundle-files.json`: canonical transport index mapping relative filenames to raw-byte SHA-256.
- `evidence-manifest.json`: existing `jade-evidence/0.1` schema, serialized as JCS.
- `manifest.sha256`: local digest marker; not an independent trust anchor.

No manifest fields were added. Its existing `evidenceUri` contains
`urn:sha256:<bundle-files.json hash>`, binding the full execution and receipts
transitively without a cycle. This content address identifies the locally supplied
index; it is not a publicly resolvable storage service. `manifestHash` and
`evidenceHash` are the same SHA-256 of JCS manifest bytes. Geometry uses the existing
JCS hash; source page digests always use original bytes. Aggregate areas remain
`null`; overlapping measurements are never summed.

The verifier checks schema/format constraints, every indexed raw-byte hash, the
exact allowed file set, receipt lengths and hashes, geometry/result consistency,
manifest reconstruction and the final commitment. Supply the independently
observed on-chain digest: replacing both content and every local digest marker
cannot be detected without an external trust anchor. Extra unindexed files are
not protected or used by verification.

## Identity, authorization and deployment

A dedicated random Testnet key is created once in ignored
`.data/testnet-demo/testnet-identity.json` with mode 0600, inside a mode-0700
directory. It is never printed or passed on a command line. This demo does not use
existing CLI identities or production credentials. Friendbot funds the account.
The RPC URL is fixed to the official Testnet endpoint; both configured and actual
network passphrases must equal `Test SDF Network ; September 2015` before signing.
There is no Mainnet fallback.

The transaction signer and fee payer are the same isolated account for this demo.
The contract validator is a distinct role, also assigned to that account by the
constructor. The constructor requires authorization and initializes `Admin`
atomically. Issuance requires `validator == Admin` and its authorization;
revocation requires Admin authorization. No rotation function exists.
The adapter rejects unexpected non-source-account authorizers.

Deployments are isolated and cached by exact Wasm SHA-256. Every reuse checks the
network, deployed Wasm bytes and actual instance Admin. There is no version getter;
byte-for-byte Wasm identity is stronger than an unverified version label. Changed
Wasm gets a separate deployment. Unknown/mismatched deployments are never modified.

## Failure and provenance

Each invocation writes an exclusive run directory under ignored `.data/demo`.
A failure receipt records the stage, sanitized error and command. A progress file
retains an observed submitted hash even if confirmation/readback fails. On a
confirmation timeout, inspect that hash before any retry. A new demo invocation
creates a new persisted validation; it is not a retry of the prior attestation.

`codeSha` is Git HEAD; `workingTreeDirty` explicitly signals uncommitted files.
`codeContentHash` hashes the current code/config files under packages, API, scripts
and contracts plus the root dependency/compiler files, including untracked new
implementation files. `processingVersion` separately fingerprints the actual
oracle/API builds and lockfile. Neither is mislabeled as a Git commit. Preserve
source code, the receipt, the bundle and database/archive backups together.
Original source archives and committed input fixtures are not overwritten.
Raw evidence and private identities remain ignored by Git.

For RPC failure, restore access to the fixed Testnet RPC. For funding failure,
check Friendbot and the public account. For contract/version/auth failure, inspect
the deployment cache and use a separate compatible deployment. Simulation errors
are fatal; submission is never attempted after a failed simulation. Archival
experiments and their distinct authorization/fee roles are described in
[soroban-storage-ttl.md](soroban-storage-ttl.md).
