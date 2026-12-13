import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StoredValidation, ValidationResult } from '@jade/schemas';
import { summarize, validationProxy } from '../server/validation-proxy';
import { lookup, type LookupState } from './validation';
import { ValidationResultView } from './validation-result';

// Synthetic HTTP and display fixtures only. No field data or decision rule.
const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const other = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const createdAt = '2026-01-01T00:00:00.000Z';
const result: ValidationResult = {
  validationId: id,
  methodology: { id: 'JADE-ENV', version: '0.1' },
  methodologyStatus: 'draft',
  status: 'INCONCLUSIVE',
  sources: [
    {
      provider: 'Test provider',
      dataset: 'Test dataset',
      layer: 'private-layer',
      crs: 'EPSG:4326',
      cutoffDate: '2020-12-31',
      datasetVersion: null,
      coverage: { status: 'unknown', reason: 'private-reason' },
      matchedEvents: 3,
      pages: [
        {
          requestUrl: 'https://private-source.invalid',
          method: 'POST',
          requestBody: 'private-query',
          retrievedAt: createdAt,
          payloadHash: 'a'.repeat(64),
          returned: 3,
        },
      ],
    },
  ],
  eventsFound: 3,
  eventAnalyses: [
    {
      eventId: 'private-a',
      analysis: {
        intersectionExists: false,
        intersectionAreaM2: 0,
        intersectionPercentage: 0,
      },
    },
    {
      eventId: 'private-b',
      analysis: {
        intersectionExists: true,
        intersectionAreaM2: 10.5,
        intersectionPercentage: 0.25,
      },
    },
  ],
  issues: [
    {
      code: 'UNCERTAIN_EVENT_DATE',
      eventId: 'private-b',
      message: 'private-time',
    },
    {
      code: 'INVALID_EVENT_GEOMETRY',
      eventId: 'private-c',
      message: 'private-coordinates',
    },
    { code: 'METHODOLOGY_PENDING_APPROVAL', message: 'private-message' },
    { code: 'INSUFFICIENT_COVERAGE', message: 'private-coverage' },
  ],
};
const stored: StoredValidation = {
  validationId: id,
  executionStatus: 'completed',
  input: {
    property_id: 'private-property',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 0],
        ],
      ],
    },
    commodity: 'private-commodity',
    cutoffDate: '2020-12-31',
  },
  result,
  error: null,
  evidence: [
    {
      payloadHash: 'a'.repeat(64),
      storageKey: 'private-storage',
      byteLength: 1,
      requestUrl: 'https://private-source.invalid',
      method: 'POST',
      retrievedAt: createdAt,
    },
  ],
  processingVersion: 'private-version',
  runtimeVersions: { db: 'private-db' },
  createdAt,
  finishedAt: createdAt,
};

function html(state: LookupState) {
  return renderToStaticMarkup(createElement(ValidationResultView, { state }));
}

function renderRun(data: StoredValidation) {
  const run = summarize(data, id);
  if (!run) throw new Error('Invalid fixture');
  return html({ kind: 'found', run });
}

afterEach(() => vi.unstubAllGlobals());

describe('lookup states (synthetic)', () => {
  it('starts without an example or result and announces loading', () => {
    expect(html({ kind: 'idle' })).not.toContain('Resultado ambiental');
    expect(html({ kind: 'loading' })).toContain('Consultando');
  });

  it('rejects invalid identifiers before fetching', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    for (const value of ['', 'invalid', id + '/details', id + '?x']) {
      expect(html(await lookup(value, new AbortController().signal))).toContain(
        'UUID válido',
      );
    }
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    [400, 'UUID válido'],
    [401, 'sem autorização'],
    [403, 'sem autorização'],
    [404, 'não encontrada'],
    [500, 'Não foi possível'],
    [502, 'Não foi possível'],
  ] as const)(
    'maps HTTP %i without exposing server messages',
    async (status, message) => {
      vi.stubGlobal(
        'fetch',
        async () => new Response('private-failure', { status }),
      );
      const view = html(await lookup(id, new AbortController().signal));
      expect(view).toContain(message);
      expect(view).not.toMatch(/private|INCONCLUSIVE|Falha operacional/);
    },
  );

  it('treats a network failure, unexpected HTML and mismatched ID as lookup errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockRejectedValueOnce(new Error('private'))
        .mockResolvedValueOnce(new Response('offline'))
        .mockResolvedValueOnce(Response.json({ validationId: other })),
    );
    for (let i = 0; i < 3; i++)
      expect((await lookup(id, new AbortController().signal)).kind).toBe(
        'error',
      );
  });

  it('uses only the local GET and passes the cancellation signal', async () => {
    const request = vi
      .fn()
      .mockResolvedValue(Response.json(summarize(stored, id)));
    vi.stubGlobal('fetch', request);
    const { signal } = new AbortController();
    expect((await lookup(id, signal)).kind).toBe('found');
    expect(request).toHaveBeenCalledWith(
      '/validations/' + id,
      expect.objectContaining({ method: 'GET', cache: 'no-store', signal }),
    );
  });

  it.each([
    ['queued', 'Na fila'],
    ['running', 'Em andamento'],
  ] as const)('renders %s without a decision', (executionStatus, label) => {
    const view = renderRun({
      ...stored,
      executionStatus,
      result: null,
      finishedAt: null,
    });
    expect(view).toContain(label);
    expect(view).toContain('Consulte novamente');
    expect(view).not.toMatch(/INCONCLUSIVE|PASS|Fontes e eventos/);
  });

  it('keeps an operational source failure separate from a completed screening', () => {
    const view = renderRun({
      ...stored,
      executionStatus: 'failed',
      result: null,
      error: {
        validationId: id,
        code: 'SOURCE_UNAVAILABLE',
        message: 'private-failure',
      },
    });
    expect(view).toContain('Falha operacional');
    expect(view).toContain('fonte ambiental');
    expect(view).not.toMatch(/private|INCONCLUSIVE|FAIL|Resultado ambiental/);
    expect(
      renderRun({ ...stored, result: { ...result, status: 'ERROR' } }),
    ).toContain('Sem parecer ambiental');
  });

  it('explains the draft, source coverage, missing measurements and measured zero', () => {
    const view = renderRun(stored);
    for (const part of [
      'Concluída',
      'INCONCLUSIVE',
      'JADE-ENV-0.1',
      'rascunho',
      'aprovação científica',
      'Test dataset',
      'Test provider',
      'Corte em 31/12/2020',
      'Desconhecida',
      'Geometria inválida',
      'Data incerta',
      '2 de 3',
      '10,5',
      '0,25%',
      '>0%</td>',
    ])
      expect(view).toContain(part);
    expect(view).not.toContain('private');
    expect(view.match(/>0%<\/td>/g)).toHaveLength(1);
  });

  it('keeps very small positive intersections distinct from a measured zero', () => {
    const view = renderRun({
      ...stored,
      result: {
        ...result,
        eventAnalyses: [
          {
            eventId: 'private-b',
            analysis: {
              intersectionExists: true,
              intersectionAreaM2: 0.00001,
              intersectionPercentage: 0.0000001,
            },
          },
        ],
      },
    });
    expect(view).toContain('0,00001');
    expect(view).toContain('0,0000001%');
    expect(view).not.toContain('>0%</td>');
  });

  it('leaves missing sources, reasons and measurements unspecified', () => {
    const noIssues = { ...result };
    delete noIssues.issues;
    const view = renderRun({
      ...stored,
      result: { ...noIssues, sources: [], eventAnalyses: [] },
    });
    expect(view).toContain('não informou motivos');
    expect(view).toContain('Fontes não informadas');
    expect(view).toContain('Nenhuma medição disponível');
    expect(view).not.toMatch(/0%|0 m²|PASS/);
  });

  it.each(['PASS', 'FAIL'] as const)(
    'renders the %s label as screening only',
    (status) => {
      const view = renderRun({
        ...stored,
        result: { ...result, status, issues: [] },
      });
      expect(view).toContain('(' + status + ')');
      expect(view).toContain('Critério de triagem');
      expect(view).toContain('não certifica conformidade jurídica integral');
    },
  );
});

describe('local GET boundary (synthetic)', () => {
  it('validates the shared contract and removes private data before delivery', () => {
    const summary = summarize(stored, id);
    expect(
      summary?.result?.eventAnalyses.map((row) => row.uncertainDate),
    ).toEqual([false, true]);
    expect(JSON.stringify(summary)).not.toMatch(
      /private|payloadHash|input|evidence|eventId|requestUrl|geometry/,
    );
    expect(summarize(stored, other)).toBeNull();
    expect(
      summarize({ ...stored, result: { ...result, validationId: other } }, id),
    ).toBeNull();
    expect(
      summarize({ ...stored, result: { ...result, eventsFound: -1 } }, id),
    ).toBeNull();
    expect(summarize({ ...stored, result: null }, id)).toBeNull();
    expect(summarize({ ...stored, executionStatus: 'running' }, id)).toBeNull();
    expect(summarize(result, id)).toBeNull();
  });

  it.each([
    'https://example.org',
    'http://secret@localhost',
    'http://localhost/?secret',
  ])('does not accept a remote host or URL credentials (%s)', (url) => {
    expect(() => validationProxy(url, id)).toThrow();
  });

  async function proxy(allowed: string, site = 'same-origin', method = 'GET') {
    const handle = validationProxy('http://127.0.0.1:3000', allowed);
    const req = {
      url: '/' + id,
      method,
      headers: { host: '127.0.0.1:5173', 'sec-fetch-site': site },
      socket: { remoteAddress: '127.0.0.1' },
    };
    const res = {
      setHeader: vi.fn(),
      writeHead: vi.fn().mockReturnThis(),
      end: vi.fn(),
    };
    await handle(
      req as Parameters<typeof handle>[0],
      res as unknown as Parameters<typeof handle>[1],
      vi.fn(),
    );
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    return res;
  }

  it('refuses unlisted, cross-site and non-GET requests before contacting the API', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    for (const response of [
      await proxy(''),
      await proxy(other),
      await proxy(id, 'cross-site'),
    ])
      expect(response.writeHead).toHaveBeenCalledWith(403);
    expect(
      (await proxy(id, 'same-origin', 'POST')).writeHead,
    ).toHaveBeenCalledWith(405);
    expect(request).not.toHaveBeenCalled();
  });

  it('distinguishes an unknown UUID from a missing route, unauthorized access and invalid payloads', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ code: 'VALIDATION_NOT_FOUND' }, { status: 404 }),
        )
        .mockResolvedValueOnce(
          Response.json({ message: 'missing route' }, { status: 404 }),
        )
        .mockResolvedValueOnce(new Response(null, { status: 403 }))
        .mockResolvedValueOnce(Response.json(result))
        .mockResolvedValueOnce(Response.json(stored)),
    );
    for (const status of [404, 502, 403, 502])
      expect((await proxy(id)).writeHead).toHaveBeenCalledWith(status);
    const response = await proxy(id);
    expect(response.end).toHaveBeenCalledWith(
      JSON.stringify(summarize(stored, id)),
    );
  });
});
