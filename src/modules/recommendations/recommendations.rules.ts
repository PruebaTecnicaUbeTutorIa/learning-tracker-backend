export const PERFORMANCE_LEVELS = [
  'NEEDS_REINFORCEMENT',
  'NEEDS_PRACTICE',
  'ADEQUATE_MASTERY',
  'NO_EVIDENCE',
] as const;

export type PerformanceLevel = (typeof PERFORMANCE_LEVELS)[number];

export interface Classification {
  level: PerformanceLevel;
  levelLabel: string;
  recommendation: string;
}

export const PRACTICE_THRESHOLD = 60;
export const MASTERY_THRESHOLD = 80;

/**
 * Classifies a topic average. The average must be passed unrounded: 59.99 is
 * still below the practice threshold. `null` means no evidence, never zero.
 */
export function classifyPerformance(average: number | null): Classification {
  if (average === null) {
    return {
      level: 'NO_EVIDENCE',
      levelLabel: 'Sin evidencia',
      recommendation: 'Realizar una evaluación diagnóstica para identificar el nivel inicial.',
    };
  }

  if (average < PRACTICE_THRESHOLD) {
    return {
      level: 'NEEDS_REINFORCEMENT',
      levelLabel: 'Requiere refuerzo',
      recommendation: 'Revisar los fundamentos del tema y realizar ejercicios guiados.',
    };
  }

  if (average < MASTERY_THRESHOLD) {
    return {
      level: 'NEEDS_PRACTICE',
      levelLabel: 'Requiere práctica',
      recommendation: 'Realizar actividades adicionales para consolidar los conocimientos.',
    };
  }

  return {
    level: 'ADEQUATE_MASTERY',
    levelLabel: 'Dominio adecuado',
    recommendation: 'Continuar con actividades de mayor complejidad.',
  };
}

/** Arithmetic mean without rounding; `null` when there are no scores. */
export function calculateAverage(scores: readonly number[]): number | null {
  if (scores.length === 0) {
    return null;
  }
  return scores.reduce((total, score) => total + score, 0) / scores.length;
}
