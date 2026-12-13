import type {
  StoredValidation,
  ValidationResult,
  SourceReport,
} from '@jade/schemas';

export const uuidPattern = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export type IssueCode = NonNullable<ValidationResult['issues']>[number]['code'];

export type Screening = Pick<
  ValidationResult,
  'status' | 'methodology' | 'methodologyStatus' | 'eventsFound'
> & {
  sources: (Pick<
    SourceReport,
    'provider' | 'dataset' | 'matchedEvents' | 'cutoffDate'
  > & {
    coverage: Pick<SourceReport['coverage'], 'status'>;
  })[];
  issues: { code: IssueCode }[];
  eventAnalyses: {
    analysis: ValidationResult['eventAnalyses'][number]['analysis'];
    uncertainDate: boolean;
  }[];
};

// The local server checks StoredValidation and removes private fields before delivery.
export type Summary = Pick<
  StoredValidation,
  'validationId' | 'executionStatus'
> & {
  result: Screening | null;
  error: Pick<NonNullable<StoredValidation['error']>, 'code'> | null;
};

export type LookupState =
  | { kind: 'idle' | 'loading' | 'invalid' | 'denied' | 'notFound' | 'error' }
  | { kind: 'found'; run: Summary };

export async function lookup(
  id: string,
  signal: AbortSignal,
): Promise<LookupState> {
  if (!uuidPattern.test(id)) return { kind: 'invalid' };
  try {
    const response = await fetch('/validations/' + id, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal,
    });
    if (response.status === 400) return { kind: 'invalid' };
    if (response.status === 401 || response.status === 403)
      return { kind: 'denied' };
    if (response.status === 404) return { kind: 'notFound' };
    if (response.status !== 200) return { kind: 'error' };
    const run: Summary = await response.json();
    if (run.validationId !== id) return { kind: 'error' };
    return { kind: 'found', run };
  } catch {
    return { kind: 'error' };
  }
}
