import type { IssueCode, LookupState, Screening, Summary } from './validation';

const executionLabels = {
  queued: 'Na fila',
  running: 'Em andamento',
  completed: 'Concluída',
  failed: 'Falha operacional',
};

const outcomes = {
  INCONCLUSIVE: 'Inconclusivo',
  PASS: 'Critério de triagem atendido',
  FAIL: 'Critério de triagem não atendido',
};

const reasons: Record<IssueCode, string> = {
  METHODOLOGY_PENDING_APPROVAL: 'A metodologia aguarda aprovação científica.',
  INSUFFICIENT_COVERAGE:
    'A cobertura das fontes para a área e a data de corte não foi comprovada.',
  INVALID_EVENT_GEOMETRY: 'Geometria inválida impediu a medição.',
  UNCERTAIN_EVENT_DATE:
    'A data disponível não permite situar a ocorrência em relação à data de corte.',
};

const coverage = {
  unknown: 'Desconhecida',
  insufficient: 'Insuficiente',
  sufficient: 'Suficiente',
};

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const small = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 4 });

function formatMeasurement(value: number) {
  // Preserve positive values that would otherwise round down to zero.
  return value < 1 ? small.format(value) : decimal.format(value);
}

function Findings({ result }: { result: Screening }) {
  const { issues, sources, eventAnalyses, eventsFound } = result;
  const positive = eventAnalyses.filter(
    ({ analysis }) => analysis.intersectionAreaM2 > 0,
  ).length;
  const counts = new Map<IssueCode, number>();
  for (const { code } of issues) counts.set(code, (counts.get(code) ?? 0) + 1);

  return (
    <>
      {(counts.size > 0 || result.status === 'INCONCLUSIVE') && (
        <>
          <h3>Motivos de incerteza</h3>
          {counts.size === 0 ? (
            <p>A API não informou motivos específicos.</p>
          ) : (
            <ul>
              {Array.from(counts, ([code, count]) => (
                <li key={code}>
                  {reasons[code]}{' '}
                  {count > 1 && <strong>({count} registros)</strong>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <h3>Fontes e eventos</h3>
      <p>
        <strong>{eventsFound}</strong>{' '}
        {eventsFound === 1 ? 'evento retornado' : 'eventos retornados'}
      </p>
      {eventsFound > 0 && (
        <p className="note">
          Os registros das fontes podem se referir à mesma ocorrência.
        </p>
      )}
      {sources.length === 0 ? (
        <p>Fontes não informadas.</p>
      ) : (
        <table aria-label="Fontes consultadas">
          <thead>
            <tr>
              <th>Fonte</th>
              <th>Cobertura</th>
              <th>Eventos</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source, index) => (
              <tr key={index}>
                <th scope="row">
                  {source.dataset}
                  <small>{source.provider}</small>
                  {/^\d{4}-\d{2}-\d{2}$/.test(source.cutoffDate) && (
                    <small>
                      Corte em{' '}
                      {source.cutoffDate.split('-').reverse().join('/')}
                    </small>
                  )}
                </th>
                <td>{coverage[source.coverage.status]}</td>
                <td>{source.matchedEvents}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h3>Medições por evento</h3>
      {eventAnalyses.length === 0 ? (
        <p>
          {eventsFound === 0
            ? 'Sem eventos para medir.'
            : 'Nenhuma medição disponível.'}
        </p>
      ) : (
        <>
          <p>
            {eventAnalyses.length} de {eventsFound}{' '}
            {eventsFound === 1 ? 'evento com medição.' : 'eventos com medição.'}
          </p>
          <p>
            <strong>{positive}</strong> com área positiva ·{' '}
            <strong>{eventAnalyses.length - positive}</strong> com área zero
          </p>
          <p className="note">
            O percentual se refere à área consultada. As interseções podem se
            sobrepor e não devem ser somadas.
          </p>
          <div
            className="measurements"
            role="region"
            aria-label="Medições por evento"
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Nº</th>
                  <th scope="col">Interseção</th>
                  <th scope="col">Área (m²)</th>
                  <th scope="col">% da área</th>
                </tr>
              </thead>
              <tbody>
                {eventAnalyses.map(({ analysis, uncertainDate }, index) => (
                  <tr key={index}>
                    <th scope="row">{index + 1}</th>
                    <td>
                      {analysis.intersectionExists ? 'Sim' : 'Não'}
                      {uncertainDate && <small>Data incerta</small>}
                    </td>
                    <td>{formatMeasurement(analysis.intersectionAreaM2)}</td>
                    <td>
                      {formatMeasurement(analysis.intersectionPercentage)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {eventAnalyses.length < eventsFound && (
        <p className="note">
          Eventos sem medição não têm área calculada. Zero indica uma medição
          realizada.
        </p>
      )}
    </>
  );
}

function Execution({ run }: { run: Summary }) {
  const { executionStatus, result, error } = run;
  return (
    <section className="execution" aria-labelledby="execution-heading">
      <h2 id="execution-heading">
        Execução · {executionLabels[executionStatus]}
      </h2>
      <p className="note">{run.validationId}</p>
      {executionStatus === 'failed' || result?.status === 'ERROR' ? (
        <div className="failure">
          <h3>Sem parecer ambiental</h3>
          <p>
            {error?.code === 'SOURCE_UNAVAILABLE'
              ? 'Uma fonte ambiental ficou indisponível. Os dados parciais não permitem emitir um parecer.'
              : error?.code === 'RESEARCH_NOT_IMPLEMENTED'
                ? 'Uma etapa necessária da pesquisa ainda não foi implementada.'
                : 'Uma falha operacional impediu a emissão do parecer.'}
          </p>
        </div>
      ) : !result ? (
        <p>
          Ainda não há resultado ambiental. Consulte novamente para atualizar o
          estado da execução.
        </p>
      ) : (
        <>
          <div className="outcome">
            <h3>Resultado ambiental</h3>
            <p className="verdict">
              {outcomes[result.status]} <span>({result.status})</span>
            </p>
            {result.status === 'INCONCLUSIVE' && (
              <p>
                A triagem não permite concluir se o critério ambiental foi
                atendido.
              </p>
            )}
            <p>
              Metodologia{' '}
              <strong>
                {result.methodology.id}-{result.methodology.version}
              </strong>{' '}
              · {result.methodologyStatus === 'draft' && 'Em estudo (rascunho)'}
            </p>
            <p className="note">
              Esta triagem não certifica conformidade jurídica integral.
            </p>
          </div>
          <Findings result={result} />
        </>
      )}
    </section>
  );
}

const feedback = {
  idle: '',
  loading: 'Consultando a validação…',
  invalid:
    'Informe um UUID válido com 32 caracteres hexadecimais e quatro hífens.',
  denied:
    'Consulta sem autorização neste ambiente. Solicite acesso ao responsável pela execução.',
  notFound: 'Validação não encontrada. Confira o UUID informado.',
  error:
    'Não foi possível consultar a validação. Verifique a conexão com a API e tente novamente.',
};

export function ValidationResultView({ state }: { state: LookupState }) {
  const waiting = state.kind === 'idle' || state.kind === 'loading';
  return (
    <>
      <div role="status" aria-atomic="true">
        {state.kind === 'found' ? (
          <span className="sr-only">
            Execução · {executionLabels[state.run.executionStatus]}
          </span>
        ) : (
          waiting && feedback[state.kind]
        )}
      </div>
      {state.kind === 'found' ? (
        <Execution run={state.run} />
      ) : (
        !waiting && (
          <p className="failure" id="lookup-error" role="alert">
            {feedback[state.kind]}
          </p>
        )
      )}
    </>
  );
}
