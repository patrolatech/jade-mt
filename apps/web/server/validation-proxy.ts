import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import { StoredValidationSchema, type StoredValidation } from '@jade/schemas';
import type { Connect } from 'vite';
import { uuidPattern, type Summary } from '../src/validation.ts';

const ajv = new Ajv({ strict: false });
addFormats(ajv);
const isStored = ajv.compile<StoredValidation>(StoredValidationSchema);

export function summarize(value: unknown, id: string): Summary | null {
  if (!isStored(value) || value.validationId !== id) return null;
  const { validationId, executionStatus, result, error } = value;
  if (executionStatus === 'failed') {
    if (result || (error && error.validationId !== id)) return null;
    const known =
      error &&
      [
        'SOURCE_UNAVAILABLE',
        'RESEARCH_NOT_IMPLEMENTED',
        'INTERNAL_ERROR',
      ].includes(error.code);
    return {
      validationId,
      executionStatus,
      result: null,
      error: known ? { code: error.code } : null,
    };
  }
  if (error) return null;
  if (executionStatus !== 'completed') {
    return result
      ? null
      : { validationId, executionStatus, result: null, error: null };
  }
  if (!result || result.validationId !== id) return null;

  // PostGIS messages can contain coordinates. Only send codes and associate
  // time uncertainty with the correct measurement before removing event IDs.
  const issues = result.issues ?? [];
  const uncertain = new Set(
    issues
      .filter(({ code }) => code === 'UNCERTAIN_EVENT_DATE')
      .map((issue) => issue.eventId),
  );
  return {
    validationId,
    executionStatus,
    error: null,
    result: {
      status: result.status,
      methodology: result.methodology,
      methodologyStatus: result.methodologyStatus,
      eventsFound: result.eventsFound,
      issues: issues.map(({ code }) => ({ code })),
      sources: result.sources.map(
        ({ provider, dataset, matchedEvents, coverage, cutoffDate }) => ({
          provider,
          dataset,
          matchedEvents,
          cutoffDate,
          coverage: { status: coverage.status },
        }),
      ),
      eventAnalyses: result.eventAnalyses.map(({ eventId, analysis }) => ({
        analysis,
        uncertainDate: uncertain.has(eventId),
      })),
    },
  };
}

export function validationProxy(
  apiUrl: string,
  allowedIds: string,
): Connect.NextHandleFunction {
  const api = new URL(apiUrl);
  if (
    !['http:', 'https:'].includes(api.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(api.hostname) ||
    api.username ||
    api.password ||
    api.search ||
    api.hash ||
    api.pathname !== '/'
  )
    throw new Error(
      'JADE_API_URL must be a loopback origin without credentials.',
    );

  const allowed = new Set(
    allowedIds.split(',').map((id) => id.trim().toLowerCase()),
  );
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const stop = (status: number) => res.writeHead(status).end();
    if (req.method !== 'GET') return stop(405);
    const id = req.url?.slice(1).toLowerCase();
    if (!id || !uuidPattern.test(id)) return stop(400);
    const site = req.headers['sec-fetch-site'];
    if (
      req.socket.remoteAddress !== '127.0.0.1' ||
      !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? '') ||
      (site && site !== 'same-origin') ||
      !allowed.has(id)
    )
      return stop(403);

    try {
      const response = await fetch(new URL('/validations/' + id, api), {
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
      if ([400, 401, 403].includes(response.status))
        return stop(response.status);
      if (
        response.status === 404 &&
        (await response.json()).code === 'VALIDATION_NOT_FOUND'
      )
        return stop(404);
      if (response.status !== 200) return stop(502);
      const summary = summarize(await response.json(), id);
      if (!summary) return stop(502);
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(summary));
    } catch {
      stop(502);
    }
  };
}
