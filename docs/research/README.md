# Research

Start with the [experimental release and evidence matrix](research-artifact-release.md)
for the experiment index, recovery procedure, observed checks and open questions.
The [machine-readable inventory](research-artifact.json) pins the research code,
datasets, document signatures and historical Testnet references.

## Multi-source evidence and Stellar · 12 December 2026

The [H04 attestation report](environmental-evidence-attestation.md) links the
signed off-chain release, Testnet receipts, separate revocation control and
replay procedure. The [recorded observations](environmental-attestation/observations.json)
include timings and charged fees. The published result remains inconclusive.

## Environmental evidence review · 12 December 2026

The [assessment of the frozen pilot](forest-conversion-validation.md) records
the three case histories, overlap fractions for 23 increments, point sampling
limitations, source ablations and the independent review protocol.
The [evaluation scripts and results](../../packages/environmental-oracle/experiments/forest-conversion/validation/)
keep the original study separate from the new observations. Human reference
labels are still pending.

## Forest conversion pilot · 12 December 2026

The [historical reconstruction experiment](forest-conversion-poc.md) compares
five source combinations across eleven windows in Mato Grosso. It includes
[fixed-site trajectories](../../packages/environmental-oracle/experiments/forest-conversion/v1/trajectory.svg),
[measurements for each configuration](../../packages/environmental-oracle/experiments/forest-conversion/v1/stages.csv)
and [experimental code](../../packages/environmental-oracle/experiments/forest-conversion/).
The sites have no documented commercial provenance. The operating API stays in draft.

## EUDR and JADE-ENV 0.2 · 12 December 2026

The [academic synthesis](eudr-academic-synthesis.md) introduces the
[regulatory analysis](eudr-regulatory-analysis.md), [requirements and code audit](eudr-requirements-matrix.md)
and [source assessment](environmental-data-adequacy.md). The
[methodology proposal](../methodology/JADE-ENV-0.2-proposal.md),
[decision cases](environmental-validation-decision-table.md),
[implementation plan](eudr-implementation-roadmap.md) and
[evaluation protocol](environmental-validation-protocol.md) remain under review.
The API still uses JADE-ENV-0.1 in draft.

## Existing prototype and research

These documents describe the implemented prototype and the evidence behind its
current assumptions:

- [P03 experimental protocol 1.0-rc1](p03/protocolo-v1.0-rc1.md) proposes
  E1–E5, the [research matrix](p03/matriz-rq.md), [data dictionary](p03/dados-brutos.md),
  [JSON Schema](p03/registro.schema.json) and [freeze checklist](p03/congelamento.md).
  The review draft does not release a final collection or authorize network operations.
- [Environmental dataset pilot v1](environmental-dataset-v1.md) links the
  versioned case inventory, offline runner, access conditions, replay results
  and proposed selection protocol for Gabriel.
- [P02 r2, restricted methodology proposal](../methodology/JADE-ENV-0.1-P02-r2.md)
  and [BE-01 evidence review](p02-verificacao-r2-2026-12-12.md) distinguish
  descriptive screening from classification. Both await human review.
- [P02 methodological review, 2026-12-12](p02-revisao-metodologica-2026-12-12.md)
  links the proposed restricted procedure, decision table, verification results,
  blank researcher record and conditional implementation plan.
- [INPE evidence and review matrix for Gabriel, 2026-12-12](inpe-jade-env-2026-12-12.md)
  covers the primary sources, new Sinop capture, controlled cases and pending decisions.
- [Source profiles](environmental-sources-v01.md): WFS layers, attributes, dates,
  pagination, and coverage limits.
- [Geometry policy](geometry-crs-policy.md): CRS, intersection and area calculations,
  and measured differences between projections.
- [Request contract](validation-input-v01.md): accepted geometry, fields, and limits.
- [Open decisions](open-questions.md): unresolved scientific and operational work.
- [Methodology](../methodology/JADE-ENV-0.1.md): decision table and approval status.
- [Evidence manifest v0.1](evidence-manifest-v01.md): field-by-field review of what
  must be preserved for audit, and the on-chain/off-chain split.
- [Evidence hashing](evidence-hashing.md): `geometryHash`, `payloadHash` and
  `evidenceHash` byte contracts (JCS/SHA-256).
- [Oracle → Evidence handoff v0.1](oracle-evidence-handoff-v01.md): mapping from
  API `ValidationResult` to `EvidenceManifestV01`, with a verified fixture.
- [Geospatial PoC week 01](geospatial-poc-week-01.md): capture/replay consolidation,
  controlled decision cases, and performance measurements.

## Running experiments

`pnpm research:sources`, `pnpm research:geometry`, and `pnpm test:live` write new
captures under the ignored `.data/research/` directory. Each accepts an explicit
output path as its first argument. Raw responses and generated results stay local;
unit tests use small synthetic inputs defined in test code.

To capture and replay a validation with local PostGIS:

```bash
pnpm test:live .data/research/api-sinop
pnpm test:replay .data/research/api-sinop
```

The live command queries WFS; replay reads the supplied capture directory and
verifies payload hashes without querying WFS.
