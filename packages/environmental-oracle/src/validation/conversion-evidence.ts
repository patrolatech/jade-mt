import { utc } from '@date-fns/utc';
import { isValid, parseISO } from 'date-fns';

// Experimental JADE-ENV 0.2. Only for reviewed evidence on one footprint.
// Neither feature dates nor the time of acquisition supply these bounds.
type Finding = 'confirmed' | 'excluded' | 'unknown';
interface ConversionEvidence {
  previousForest: Finding;
  agriculturalConversion: Finding;
  positiveOverlap: Finding;
  disputed: boolean;
  // Inclusive outer bounds on the possible conversion days in one calendar.
  earliest: string | null;
  latest: string | null;
}

function calendarDay(value: string | null): value is string {
  return (
    value !== null &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    isValid(parseISO(value, { in: utc }))
  );
}

// A finding about one candidate cannot determine coverage or a product verdict.
export function assessConversionCandidate(
  evidence: ConversionEvidence,
  assessmentEnd: string,
): 'in-window' | 'outside-window' | 'excluded' | 'unresolved' {
  const cutoff = '2020-12-31';
  if (
    evidence.disputed ||
    !calendarDay(assessmentEnd) ||
    assessmentEnd <= cutoff
  )
    return 'unresolved';

  const facts = [
    evidence.previousForest,
    evidence.agriculturalConversion,
    evidence.positiveOverlap,
  ];
  if (facts.includes('excluded')) return 'excluded';

  const { earliest, latest } = evidence;
  if (
    (earliest !== null && !calendarDay(earliest)) ||
    (latest !== null && !calendarDay(latest)) ||
    (earliest !== null && latest !== null && earliest > latest)
  )
    return 'unresolved';
  if (
    (latest !== null && latest <= cutoff) ||
    (earliest !== null && earliest > assessmentEnd)
  )
    return 'outside-window';
  if (
    earliest === null ||
    earliest <= cutoff ||
    latest === null ||
    latest > assessmentEnd ||
    !facts.every((finding) => finding === 'confirmed')
  )
    return 'unresolved';
  return 'in-window';
}
