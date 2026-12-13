# JADE-ENV-0.1 — Technical Decision Proposal

Status: **DRAFT — pending researcher approval**. Code and passing tests do not
establish approval. The default execution returns INCONCLUSIVE with
METHODOLOGY_PENDING_APPROVAL and the available measurements and evidence. No HTTP
parameter or environment variable can declare approval.

## Proposed amendment for review · 2026-12-12

The [INPE evidence, controlled cases and approval matrix for Gabriel](../research/inpe-jade-env-2026-12-12.md)
support keeping real results inconclusive. The proposed question is whether
eligible primary vegetation loss occurred within the assessed polygon after
the end of the cutoff day and through a documented assessment end. The end,
event definition and geographic scope still need approval. Retrieval time
does not establish the end of an observed period.

Treat PRODES increments as candidates for review and DETER alerts as signals
requiring corroboration. Distinguish clearing, mining, degradation, fire and
selective logging. An unmapped class or conflicting revision that could change
the outcome blocks a conclusion. The experimental rule does **not** implement
class selection, coverage assessment, scene pairing or positional uncertainty.
Its controlled fixtures supply the eligible universe and coverage explicitly.
Do not enable it on live data by changing a coverage label.

## Temporal input

`cutoffDate` is a UTC calendar day, included in the earlier period: an occurrence
on that date belongs to "before or on the cutoff." Daily dates are validated
against the calendar, including leap years. Monthly precision spans the first
through the last day of the month; an occurrence year spans January 1 through
December 31. An interval crossing the cutoff is uncertain. Missing dates, invalid
values, and unknown semantics are never converted into exact dates. Parsing,
period boundaries, and comparisons use `date-fns` with UTC context.

DETER `view_date` and PRODES `image_date` represent observations, rather than the
exact start of an occurrence. The `xsd:date` schema defines the format, not its
environmental meaning. An observation after the cutoff may detect an earlier
occurrence. In this proposal, an observation before or on the cutoff bounds the
occurrence to the earlier period; a later observation remains uncertain. The
researcher must review this inference for the selected event classes. A single
earlier image cannot establish the absence of later changes. For a persistent
change, consider the interval between a verified earlier intact state and the
first confirmed changed state of the same footprint. Only an interval entirely
after the cutoff could support C. A missing lower bound or an interval spanning
the cutoff cannot establish C. See the [worked 2020 example](../research/inpe-jade-env-2026-12-12.md#como-testar-o-tempo-de-uma-ocorrência).

PRODES `year` remains a reporting year (`temporalBasis: prodes-year`), without
conversion to January 1, December 31, or a calendar year of occurrence. It is
retained alongside the image date in `sourceAttributes.reportingYear`. It only
fills `observedAt` when `image_date` is missing. Relating this reporting cycle to an
occurrence requires a scientific decision; the experimental rule treats it as
uncertain. Normal source queries use no temporal filter: older, undated, and
coarse observations remain available for analysis. WFS temporal filters were
researched separately.

## Executable decision table

Only controlled tests inject `evaluateDecisionProposal`. The proposal checks
coverage labels and temporal relations for positive areas. The API always
adds `METHODOLOGY_PENDING_APPROVAL` to a completed default run. Other issues
can coexist. HTTP success and `numberMatched` do not establish coverage.

| Case / condition, in precedence order                                                                                    | Proposal                                 | Current default API                               |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------- |
| Invalid input or invalid property geometry                                                                               | Request error before acquisition         | HTTP 400, or 413 for body >1 MiB                  |
| D3 — selected source failed, timeout, incomplete page, invalid WFS payload/CRS/date or limit exceeded                    | Operational ERROR, no partial result     | HTTP 503 / SOURCE_UNAVAILABLE                     |
| Archive, database or internal failure, including a null SQL area for valid inputs                                        | Operational ERROR                        | HTTP 500 / INTERNAL_ERROR                         |
| Topologically invalid event                                                                                              | INCONCLUSIVE, no measurement for that ID | HTTP 200 + INVALID_EVENT_GEOMETRY                 |
| Missing event measurement in the injected rule                                                                           | INCONCLUSIVE                             | Inconsistent persisted findings fail finalization |
| D1 — insufficient or unknown coverage                                                                                    | INCONCLUSIVE                             | HTTP 200 + INSUFFICIENT_COVERAGE                  |
| D2 — missing date, ambiguous interval or uncertain semantics for a positive intersection                                 | INCONCLUSIVE                             | HTTP 200 + UNCERTAIN_EVENT_DATE                   |
| A — no positive-area intersection, sufficient coverage                                                                   | PASS                                     | INCONCLUSIVE while DRAFT                          |
| B — at least one positive intersection, all classified before or on cutoff, including the earlier observation hypothesis | PASS                                     | INCONCLUSIVE while DRAFT                          |
| C — at least one occurrence established after the cutoff, with no remaining uncertainty                                  | FAIL                                     | INCONCLUSIVE while DRAFT                          |

Insufficient data and uncertainty take precedence, including in mixed event sets.
This precedence requires researcher approval. Boundary contact with zero area does
not count as affected area. Measurements are associated by feature ID, regardless
of array order. Missing measurements prevent PASS/FAIL. ERROR uses the HTTP failure
channel; a successful 200 response never disguises an operational failure. All
four statuses remain in the shared schema.

For real data the proposed amendment would additionally require all gates in
the [review matrix](../research/inpe-jade-env-2026-12-12.md#matriz-para-gabriel)
before A, B or C. Pending decisions about classes, scope, detectable area,
revisions or a borderline measurement would keep the case INCONCLUSIVE.
These are proposed safeguards. The API currently has no separate issue code
for each of them.

## Coverage and sources

PRODES Amazon and DETER Amazon are queried by default, with explicit source
selection through configuration. The prototype does not claim full coverage of
Mato Grosso, Cerrado/Pantanal, cloudy periods, or unpublished intervals. Areas
from the two sources are not summed as a deduplicated union, and a failing source
is not silently replaced by the other. Raw pages, parameters, retrieval times,
and hashes are preserved. Non-transactional pagination remains a limitation.

Proposed evidence for sufficiency includes the approved products by biome
and vegetation type, dated observation masks for every polygon component,
valid scenes on both sides of the cutoff where needed, gaps and exclusion
masks, detection and publication limits, and a coherent edition closed through
the assessment end. Missing evidence means `unknown`. A documented breach
of an approved criterion means `insufficient`. Only passing every required
check could justify `sufficient`. These checks have no approved numerical
thresholds. See the [coverage procedure](../research/inpe-jade-env-2026-12-12.md#como-verificar-cobertura-antes-de-classificar)
and [spatial sensitivity analysis](../research/geometry-crs-policy.md).

## Tests and approval

The controlled cases use synthetic sources with declared coverage, including
unknown and insufficient cases. Tests inject `evaluateDecisionProposal` for
the decision scenarios. Calendar tests also exercise the function directly.
They do not establish environmental validity or
scientific approval. API tests verify DRAFT behavior and the distinction between
insufficient data and operational failure. After approval, activation requires a
reviewed code change referencing the approval and updating production tests.

## Researcher approval record

Gabriel is the requested reviewer. No scientific acceptance was found in the
reviewed materials. Record each [matrix ID](../research/inpe-jade-env-2026-12-12.md#matriz-para-gabriel)
with decision, rationale, scope, restrictions, methodology version, reviewer,
date and a durable approval reference. Keep unresolved IDs pending.

| Decision                                                     | Available proposal / evidence                                  | Status         |
| ------------------------------------------------------------ | -------------------------------------------------------------- | -------------- |
| 01–02, 04 — scope, product selection and sufficient coverage | WFS, ISO metadata, observation masks and publication limits    | Pending        |
| 03, 05 — classes, observation, occurrence and cutoff         | Source labels, timing evidence and 2020 baseline               | Pending        |
| 06–08 — topology, CRS, precision, thresholds and overlap     | PostGIS experiments and geometry-crs-policy.md                 | Pending        |
| 09–10 — precedence, independent evaluation and activation    | Decision table and controlled cases C01–C08                    | Pending        |
| Automatic repair                                             | Keep disabled; ST_MakeValid changes the type in the experiment | Not authorized |
| Responsible researcher, date, and approval reference         | Record with the accepted scope                                 | Not provided   |

The activity plan requires these decisions with the researcher. This proposal is
ready for review; it does not replace approval, and PASS is not a legal compliance
conclusion.
