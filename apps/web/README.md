# JADE-MT validation lookup

This React/Vite app reads one saved execution at a time through
`GET /validations/:validationId`. The form never starts a validation or contacts
TerraBrasilis. No example or public demonstrator data is loaded.

## Access boundary

Use a **trusted, single-user local environment** with a database containing only
runs this operator is authorized to inspect. A UUID identifies a run. It grants
no permission. The current Fastify route has no user authentication or per-run
authorization and returns the input geometry, source requests and archive
metadata. Anyone with direct API access can bypass the web filter. Keep both
services on loopback. Do not publish, tunnel or share this setup.

For development and preview, the Vite server handles the same GET path. It
rejects unlisted IDs before accessing the API, checks the response against
`StoredValidationSchema` from `@jade/schemas` and checks the run IDs. It sends
only the fields needed for display with `Cache-Control: no-store`. Raw messages
can include coordinates, so the UI uses explanations keyed by issue code.
Measurement numbers are row positions. Date uncertainty is matched by event ID
before the proxy removes these IDs.

This filter limits the local demonstration. It does not authenticate people.
A shared deployment requires backend authentication, authorization for each
execution and a reviewed minimum response. A static copy of `dist` alone has
no proxy. Avoid request logging of UUIDs and sharing unredacted screenshots.

## Run locally

Use Node 24 and pnpm 10.34.5. From the repository root, follow the
[local setup](../../README.md#local-development). The API needs PostgreSQL
with PostGIS, the existing migrations and validation persistence enabled.
A replay without persistence does not register this GET route.

Set the following **server-only** values in the shell running Vite or in
`apps/web/.env.local` (ignored). Restart Vite after changing them.

| Variable               | Meaning                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `JADE_API_URL`         | Local API origin, default `http://127.0.0.1:3000`. No path, credentials, query or fragment.       |
| `JADE_WEB_ALLOWED_IDS` | Comma-separated UUIDs of previously authorized runs. Empty by default, which denies every lookup. |

Keep secrets out of these settings and the browser. To start the services
separately after local database setup, run `pnpm build:packages`, then
`LOG_LEVEL=silent pnpm --filter @jade/api dev` and, in another terminal,
`pnpm --filter @jade/web dev`. Open <http://127.0.0.1:5173>, paste an authorized
UUID, and select **Consultar**. **Limpar** clears the result and the field.

For a new authorized research run on an isolated local database, the existing
`pnpm test:live` command uses the versioned Sinop study window and contacts
PRODES and DETER. Use the same database for the API and the script. Keep the
returned UUID, payloads and receipts private under the ignored `.data/`
directory. Authorize only the saved run needed for the demonstration.
The study window does not establish a verified farm or legal compliance.

## Interpreting a lookup

- Malformed UUIDs are rejected before sending. An unlisted ID or an upstream
  401/403 shows access denied. Only an authorized lookup returning the API's
  `VALIDATION_NOT_FOUND` gives the missing-record message.
- A network failure, missing backend route, timeout or incompatible response
  gives a lookup error. It says nothing about the execution's outcome.
- `queued` and `running` have no assessment. Submit again to refresh.
  `failed` and `ERROR` signal operational failure, including source outages.
- For a completed run, the page reports the stored screening, methodology,
  source counts and coverage, issue counts and individual measurements.
  Unmeasured events have no area. Measured zero stays zero. Percentages
  refer to the submitted area. Overlapping intersections are never added.
- [JADE-ENV-0.1](../../docs/methodology/JADE-ENV-0.1.md) remains a draft and
  the default is `INCONCLUSIVE`. A screening label such as `PASS` does not
  certify full legal compliance. The GET supplies no publication status.

## Verification

Run `pnpm test` for the offline suite, or `pnpm exec vitest run apps/web`
after building packages. The web tests use explicitly synthetic fixtures.
Run `pnpm --filter @jade/web build` to typecheck and bundle the app.

For a browser check, submit by keyboard, verify that editing clears any old
result, retry after a connection error, and compare an authorized result with
its saved source counts, uncertainty codes and per-event measurements.
Check the narrow layout and confirm that the network response contains no
input, evidence, raw messages, page URLs, storage keys or event IDs.
