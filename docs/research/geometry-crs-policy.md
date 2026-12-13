# Geometry and CRS policy

Experimental spatial policy; approval is pending in
[JADE-ENV-0.1](../methodology/JADE-ENV-0.1.md).

## Coordinates and operations

PRODES and DETER capabilities declare EPSG:4674 (SIRGAS 2000). The adapter sends
SRID=4326 filters and requests EPSG:4326 output, rejecting responses with missing
or different CRS metadata. WFS performs the requested transformation.
`ST_SetSRID` only labels coordinates; it does not reproject them.

| Operation          | Implementation                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| Parse and validate | `ST_GeomFromGeoJSON`, `ST_IsValid`, `ST_IsValidReason`; reject empty or non-positive-area geometry |
| Intersect          | `ST_Intersection` on geometry 4326, using GeoJSON planar edges                                     |
| Measure            | `ST_Area(intersection::geography)` in m²                                                           |
| Percentage         | 100 × intersection area / property area excluding holes; capped at 100% per event                  |

Positive area defines an intersection; point and edge contact return zero.
Events are measured independently, so overlapping event areas must not be summed
as a union. There is no scientific epsilon or automatic geometry repair.
`ST_MakeValid` appears only in research and tests: it changed a self-intersecting
Polygon to a MultiPolygon in the recorded experiment.

Geometry intersection followed by geography area is a prototype choice. Long
edges, densification, tolerances, and a processing projection need review. The
alternative [geography intersection](https://postgis.net/docs/ST_Intersection.html)
selects a projection internally and can produce a different boundary.

## Precision and uncertainty review · 2026-12-12

[RFC 7946 sections 3.1.1, 3.1.10 and 4](https://www.rfc-editor.org/rfc/rfc7946.html#section-3.1.1)
specifies “longitude and latitude” and a “straight Cartesian line” for a
segment within this domain. Coordinate digits do not encode observational
uncertainty. Keep GeoJSON XY order explicit across the WFS filter, output and
database. A CRS label and range check alone cannot detect all axis swaps or
datum errors. Compare known control points against a documented source
transformation before expanding the domain.

In the PostGIS 3.5 manual, [ST_Transform](https://postgis.net/docs/manual-3.5/ST_Transform.html)
“actually changes the coordinates” and [ST_IsValid](https://postgis.net/docs/manual-3.5/ST_IsValid.html)
checks validity “in 2D”. [ST_Intersection](https://postgis.net/docs/manual-3.5/ST_Intersection.html)
on geography chooses a “best fit planar spatial ref”. The current geometry
clip keeps the submitted straight segments in degrees, then [ST_Area](https://postgis.net/docs/manual-3.5/ST_Area.html)
on geography computes area “on a spheroid with units in square meters”.
The clipped vertices are connected geodesically for measurement. Subdivision
of a long straight edge can therefore change its area. Validity in 2D cannot
establish ground accuracy.

The [worksheet](../../packages/database/sql/intersection-research.sql) was
rerun on 2026-12-12 with PostgreSQL 17.5, PostGIS 3.5.2, GEOS 3.9.0 and
PROJ 7.2.1. The four projection comparisons below matched to the displayed
precision. A third experiment shifts only the western boundary of an adjacent
rectangle relative to the Sinop example's eastern boundary (−55.4°, latitude
−12° to −11.8°). The final column is a research-only perturbation.

| Offset (°) | Current clip (m²) | Geography clip (m²) | Event snapped to 0.000001° grid (m²) |
| ---------: | ----------------: | ------------------: | -----------------------------------: |
| −0.0000001 |      241.02783156 |        241.02783150 |                                    0 |
|          0 |                 0 |                   0 |                                    0 |
| +0.0000001 |                 0 |                   0 |                                    0 |

This constructed sliver demonstrates why no pre-rounding, buffer or grid is
applied. It supplies no estimate of the actual displacement of either layer.
The [integration cases](../../packages/database/src/postgis-geometry-repository.integration.test.ts)
also check the exact 50% reference by rotational symmetry of two congruent
components, edge and point contact, holes, invalidity and duplicate coverage.
The 0.2% projection comparison below is a regression check only.

**Proposal for review.** Separate floating-point test tolerances, sensor
resolution, source mapping and release limits, positional uncertainty of both
boundaries and the scientific affected-area threshold. None determines the
others. Calibrate displacement and area error against independently reviewed
controls stratified by product, epoch, location, shape and size. Compare
appropriate local/equal-area projections and densification before approving
an extent or maximum segment length. Test translated boundaries and alternative
representations against that calibration. If plausible areas straddle a
decision threshold or a gap can become an overlap, retain INCONCLUSIVE.
Equality at a future threshold needs an explicit rule. No numeric tolerance,
deduplication policy or automatic repair has been approved. See
[INPE evidence B, G and matrix 06–08](inpe-jade-env-2026-12-12.md).

## Recorded experiments

[The SQL worksheet](../../packages/database/sql/intersection-research.sql) compares
0.2° rectangles at four Mato Grosso locations. In the September 18, 2026 run,
area differences relative to ellipsoidal area were:

| Sample | Brazil Polyconic 5880 | SIRGAS UTM 21S 31981 |
| ------ | --------------------- | -------------------- |
| Sinop  | +0.03297%             | −0.01396%            |
| West   | +0.51471%             | +0.17763%            |
| East   | +0.05715%             | +0.63774%            |
| South  | +0.12608%             | −0.07999%            |

These are sample comparisons, not universal error bounds. The 4674→4326
transformation preserved numeric coordinates in this PROJ installation; this
does not establish datum equivalence. The Sinop partial-intersection test uses
a 0.2% tolerance against a projected area in EPSG:5880 from the same engine.

Run `pnpm research:geometry` with local PostGIS to create a new capture under
`.data/research/`, including PostGIS/GEOS/PROJ versions. Generated results are not
committed. Do not extrapolate these tests to continental or
antimeridian-crossing polygons.
