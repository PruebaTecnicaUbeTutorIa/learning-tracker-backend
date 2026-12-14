import { afterAll, describe, expect, it, vi } from 'vitest';

const database = vi.hoisted(() => ({
  studentUpsert: vi.fn(),
  topicUpsert: vi.fn(),
  assessmentUpsert: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock('../src/database/prisma.js', () => ({
  prisma: {
    student: { upsert: database.studentUpsert },
    topic: { upsert: database.topicUpsert },
    assessment: { upsert: database.assessmentUpsert },
    $disconnect: database.disconnect,
  },
}));

interface StudentInput {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

interface TopicInput {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

interface AssessmentInput {
  id: string;
  studentId: string;
  topicId: string;
  score: number;
  type: string;
  createdAt: Date;
  updatedAt: Date;
}

describe('deterministic non-destructive seed', () => {
  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('upserts all required records without updating or deleting existing data', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

    // The mock exposes no delete operation: successful completion also proves none is called.
    await import('../prisma/seed.js');

    expect(database.studentUpsert).toHaveBeenCalledTimes(10);
    expect(database.topicUpsert).toHaveBeenCalledTimes(5);
    expect(database.assessmentUpsert).toHaveBeenCalledTimes(50);
    expect(database.disconnect).toHaveBeenCalledOnce();

    const studentCalls = database.studentUpsert.mock.calls.map(([input]) => input);
    const topicCalls = database.topicUpsert.mock.calls.map(([input]) => input);
    const assessmentCalls = database.assessmentUpsert.mock.calls.map(([input]) => input);

    for (const call of [...studentCalls, ...topicCalls, ...assessmentCalls]) {
      expect(call.update).toEqual({});
      expect(call.where).toEqual({ id: call.create.id });
    }

    const students = studentCalls.map(({ create }) => create as StudentInput);
    const topics = topicCalls.map(({ create }) => create as TopicInput);
    const assessments = assessmentCalls.map(({ create }) => create as AssessmentInput);

    expect(students.map(({ id }) => id)).toEqual(
      Array.from(
        { length: 10 },
        (_, index) => `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      ),
    );
    expect(new Set(students.map(({ email }) => email)).size).toBe(10);
    expect(students.every(({ email }) => email.endsWith('@example.com'))).toBe(true);

    expect(topics.map(({ name }) => name)).toEqual([
      'Variables y tipos de datos',
      'Operadores',
      'Estructuras condicionales',
      'Estructuras repetitivas',
      'Funciones',
    ]);
    expect(topics.map(({ id }) => id)).toEqual(
      Array.from(
        { length: 5 },
        (_, index) => `20000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      ),
    );

    expect(assessments.map(({ id }) => id)).toEqual(
      Array.from(
        { length: 50 },
        (_, index) => `30000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      ),
    );
    expect(new Set(assessments.map(({ type }) => type))).toEqual(
      new Set(['DIAGNOSTIC', 'PRACTICE', 'REINFORCEMENT']),
    );
    expect(assessments.map(({ score }) => score)).toEqual(expect.arrayContaining([0, 60, 80, 100]));
    expect(
      assessments.every(({ score }) => Number.isInteger(score) && score >= 0 && score <= 100),
    ).toBe(true);

    const studentIds = new Set(students.map(({ id }) => id));
    const topicIds = new Set(topics.map(({ id }) => id));
    for (const studentId of studentIds) {
      const studentAssessments = assessments.filter(
        (assessment) => assessment.studentId === studentId,
      );
      expect(studentAssessments).toHaveLength(5);
      expect(new Set(studentAssessments.map(({ topicId }) => topicId)).size).toBe(4);
    }
    expect(assessments.every(({ studentId }) => studentIds.has(studentId))).toBe(true);
    expect(assessments.every(({ topicId }) => topicIds.has(topicId))).toBe(true);

    for (const record of [...students, ...topics, ...assessments]) {
      expect(record.updatedAt).toEqual(record.createdAt);
      expect(Number.isNaN(record.createdAt.getTime())).toBe(false);
    }
  });
});
