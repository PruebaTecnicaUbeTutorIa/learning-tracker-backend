import { describe, expect, it } from 'vitest';
import {
  calculateAverage,
  classifyPerformance,
  type PerformanceLevel,
} from '../src/modules/recommendations/recommendations.rules.js';

describe('classifyPerformance', () => {
  it.each<[number, PerformanceLevel]>([
    [0, 'NEEDS_REINFORCEMENT'],
    [35, 'NEEDS_REINFORCEMENT'],
    [59, 'NEEDS_REINFORCEMENT'],
    [59.99, 'NEEDS_REINFORCEMENT'],
    [60, 'NEEDS_PRACTICE'],
    [60.01, 'NEEDS_PRACTICE'],
    [70, 'NEEDS_PRACTICE'],
    [79.99, 'NEEDS_PRACTICE'],
    [80, 'ADEQUATE_MASTERY'],
    [90, 'ADEQUATE_MASTERY'],
    [100, 'ADEQUATE_MASTERY'],
  ])('classifies an average of %s as %s', (average, level) => {
    expect(classifyPerformance(average).level).toBe(level);
  });

  it('treats a missing average as no evidence, not as zero', () => {
    const noEvidence = classifyPerformance(null);

    expect(noEvidence.level).toBe('NO_EVIDENCE');
    expect(noEvidence.recommendation).toContain('diagnóstica');
    expect(noEvidence.level).not.toBe(classifyPerformance(0).level);
  });

  it('returns the prescribed recommendation for each level', () => {
    expect(classifyPerformance(10)).toEqual({
      level: 'NEEDS_REINFORCEMENT',
      levelLabel: 'Requiere refuerzo',
      recommendation: 'Revisar los fundamentos del tema y realizar ejercicios guiados.',
    });
    expect(classifyPerformance(60)).toEqual({
      level: 'NEEDS_PRACTICE',
      levelLabel: 'Requiere práctica',
      recommendation: 'Realizar actividades adicionales para consolidar los conocimientos.',
    });
    expect(classifyPerformance(80)).toEqual({
      level: 'ADEQUATE_MASTERY',
      levelLabel: 'Dominio adecuado',
      recommendation: 'Continuar con actividades de mayor complejidad.',
    });
    expect(classifyPerformance(null).levelLabel).toBe('Sin evidencia');
  });
});

describe('calculateAverage', () => {
  it('returns null without scores', () => {
    expect(calculateAverage([])).toBeNull();
  });

  it('keeps zero as a real average', () => {
    expect(calculateAverage([0, 0])).toBe(0);
  });

  it('does not round the result', () => {
    expect(calculateAverage([60, 60, 59])).toBeCloseTo(59.6667, 4);
    expect(calculateAverage([80, 80, 79])).toBeLessThan(80);
    expect(calculateAverage([100, 60])).toBe(80);
  });

  it('does not let a rounded value cross a threshold', () => {
    const average = calculateAverage([60, 60, 59, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60]);
    expect(average).toBeLessThan(60);
    expect(classifyPerformance(average).level).toBe('NEEDS_REINFORCEMENT');
  });
});
