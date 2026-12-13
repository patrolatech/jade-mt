import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { lookup, type LookupState } from './validation';
import { ValidationResultView } from './validation-result';

export function ValidationLookup() {
  const [value, setValue] = useState('');
  const [state, setState] = useState<LookupState>({ kind: 'idle' });
  const pending = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function edit(next: string) {
    pending.current?.abort();
    setValue(next);
    setState({ kind: 'idle' });
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setState({ kind: 'loading' });
    const next = await lookup(value.trim().toLowerCase(), request.signal);
    if (request.signal.aborted) return;
    setState(next);
    if (next.kind === 'invalid') input.current?.focus();
  }

  return (
    <>
      <h2>Consulta de validação ambiental</h2>
      <p className="note" id="access-note">
        Uso local restrito. O UUID identifica a execução. O acesso depende de
        autorização prévia.
      </p>
      <form onSubmit={submit} autoComplete="off">
        <label htmlFor="validation-id">UUID da validação</label>
        <div className="controls">
          <input
            id="validation-id"
            ref={input}
            value={value}
            onChange={(event) => edit(event.target.value)}
            placeholder="Cole o UUID da execução"
            spellCheck={false}
            autoCapitalize="none"
            aria-invalid={state.kind === 'invalid'}
            aria-describedby={
              state.kind === 'invalid' ? 'lookup-error' : 'access-note'
            }
          />
          <button disabled={state.kind === 'loading'}>Consultar</button>
          {value && (
            <button
              type="button"
              className="clear"
              onClick={() => {
                edit('');
                input.current?.focus();
              }}
            >
              Limpar
            </button>
          )}
        </div>
      </form>
      <ValidationResultView state={state} />
    </>
  );
}
