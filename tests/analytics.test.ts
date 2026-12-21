import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/database/prisma.js';
import { AssessmentType } from '../src/generated/prisma/client.js';

const topicIds = {
  variables: '20000000-0000-4000-8000-000000000001',
  operators: '20000000-0000-4000-8000-000000000002',
  conditionals: '20000000-0000-4000-8000-000000000003',
  loops: '20000000-0000-4000-8000-000000000004',
  functions: '20000000-0000-4000-8000-000000000005',
} as const;
const absentTopicId = '99999999-9999-4999-8999-999999999999';
const seededStudentId = '10000000-0000-4000-8000-000000000001';

interface TopicPerformance {
  id: string;
  name: string;
  assessmentCount: number;
  averageScore: number | null;
}

interface AnalyticsSummary {
  filters: { type: string | null; topicId: string | null };
  lowScoreThreshold: number;
  totalStudents: number;
  totalTopics: number;
  totalAssessments: number;
  averageScore: number | null;
  assessmentsBelowThreshold: number;
  topicsBelowThreshold: number;
  lowestAverageTopic: TopicPerformance | null;
  topics: TopicPerformance[];
}

async function getSummary(query: Record<string, string> = {}): Promise<AnalyticsSummary> {
  const response = await request(app).get('/api/analytics/summary').query(query).expect(200);
  return (response.body as { data: AnalyticsSummary }).data;
}

describe('analytics summary over the seed data', () => {
  it('returns global indicators and topics ordered by ascending average', async () => {
    const summary = await getSummary();

    expect(summary).toMatchObject({
      filters: { type: null, topicId: null },
      lowScoreThreshold: 60,
      totalStudents: 10,
      totalTopics: 5,
      totalAssessments: 50,
      averageScore: 64.96,
      assessmentsBelowThreshold: 20,
      topicsBelowThreshold: 1,
    });
    expect(summary.topics).toEqual([
      {
        id: topicIds.variables,
        name: 'Variables y tipos de datos',
        assessmentCount: 10,
        averageScore: 55,
      },
      { id: topicIds.operators, name: 'Operadores', assessmentCount: 10, averageScore: 61.2 },
      { id: topicIds.functions, name: 'Funciones', assessmentCount: 10, averageScore: 67 },
      {
        id: topicIds.loops,
        name: 'Estructuras repetitivas',
        assessmentCount: 10,
        averageScore: 69.2,
      },
      {
        id: topicIds.conditionals,
        name: 'Estructuras condicionales',
        assessmentCount: 10,
        averageScore: 72.4,
      },
    ]);
    expect(summary.lowestAverageTopic).toEqual(summary.topics[0]);
  });

  it('filters by type while keeping student and topic totals global', async () => {
    const summary = await getSummary({ type: 'PRACTICE' });

    expect(summary).toMatchObject({
      filters: { type: 'PRACTICE', topicId: null },
      totalStudents: 10,
      totalTopics: 5,
      totalAssessments: 17,
      averageScore: 60.94,
      assessmentsBelowThreshold: 8,
      topicsBelowThreshold: 3,
    });
    expect(summary.topics.map(({ id, averageScore }) => [id, averageScore])).toEqual([
      [topicIds.conditionals, 45],
      [topicIds.operators, 54.5],
      [topicIds.variables, 55],
      [topicIds.loops, 68.25],
      [topicIds.functions, 78.33],
    ]);
    expect(summary.lowestAverageTopic?.id).toBe(topicIds.conditionals);
  });

  it('rounds averages to two decimals and counts topics just below the threshold', async () => {
    const summary = await getSummary({ type: 'DIAGNOSTIC' });

    expect(summary.averageScore).toBe(69.65);
    expect(summary.topicsBelowThreshold).toBe(1);
    expect(summary.topics[0]).toEqual({
      id: topicIds.loops,
      name: 'Estructuras repetitivas',
      assessmentCount: 3,
      averageScore: 59.33,
    });
    expect(summary.topics.map(({ assessmentCount }) => assessmentCount)).toEqual([3, 4, 3, 4, 3]);
  });

  it('limits the topic breakdown when filtering by topicId', async () => {
    const summary = await getSummary({ topicId: topicIds.conditionals });

    expect(summary).toEqual({
      filters: { type: null, topicId: topicIds.conditionals },
      lowScoreThreshold: 60,
      totalStudents: 10,
      totalTopics: 5,
      totalAssessments: 10,
      averageScore: 72.4,
      assessmentsBelowThreshold: 4,
      topicsBelowThreshold: 0,
      lowestAverageTopic: {
        id: topicIds.conditionals,
        name: 'Estructuras condicionales',
        assessmentCount: 10,
        averageScore: 72.4,
      },
      topics: [
        {
          id: topicIds.conditionals,
          name: 'Estructuras condicionales',
          assessmentCount: 10,
          averageScore: 72.4,
        },
      ],
    });
  });

  it('combines type and topicId filters', async () => {
    const summary = await getSummary({ type: 'PRACTICE', topicId: topicIds.conditionals });

    expect(summary).toMatchObject({
      filters: { type: 'PRACTICE', topicId: topicIds.conditionals },
      totalStudents: 10,
      totalTopics: 5,
      totalAssessments: 2,
      averageScore: 45,
      assessmentsBelowThreshold: 2,
      topicsBelowThreshold: 1,
      topics: [
        {
          id: topicIds.conditionals,
          name: 'Estructuras condicionales',
          assessmentCount: 2,
          averageScore: 45,
        },
      ],
    });
    expect(summary.lowestAverageTopic?.id).toBe(topicIds.conditionals);
  });
});

describe('analytics summary parameter validation', () => {
  it.each([
    ['an unknown type', { type: 'EXAM' }],
    ['a lowercase type', { type: 'practice' }],
    ['an empty type', { type: '' }],
    ['a malformed topicId', { topicId: 'not-a-uuid' }],
    ['an unsupported parameter', { topicID: topicIds.variables }],
  ])('rejects %s with VALIDATION_ERROR', async (_name, query) => {
    const response = await request(app).get('/api/analytics/summary').query(query).expect(400);

    expect(response.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid analytics filters' },
    });
  });

  it('rejects a repeated type parameter', async () => {
    const response = await request(app)
      .get('/api/analytics/summary?type=PRACTICE&type=DIAGNOSTIC')
      .expect(400);

    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns NOT_FOUND for a valid but absent topicId', async () => {
    const response = await request(app)
      .get('/api/analytics/summary')
      .query({ topicId: absentTopicId })
      .expect(404);

    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Topic not found' } });
  });
});

describe('analytics summary ties, topics without assessments and empty sets', () => {
  // The later-created tied topic has the smaller id, so the test proves that
  // creation date (not id) decides the tie.
  const tiedEarlier = {
    id: '40000000-0000-4000-8000-000000000002',
    name: 'Analytics tie earlier',
    createdAt: new Date(Date.UTC(2026, 2, 1, 9)),
  };
  const tiedLater = {
    id: '40000000-0000-4000-8000-000000000001',
    name: 'Analytics tie later',
    createdAt: new Date(Date.UTC(2026, 2, 2, 9)),
  };
  const withoutAssessments = {
    id: '40000000-0000-4000-8000-000000000003',
    name: 'Analytics without assessments',
    createdAt: new Date(Date.UTC(2026, 2, 3, 9)),
  };
  const temporaryTopics = [tiedEarlier, tiedLater, withoutAssessments];
  const temporaryAssessmentIds = [
    '50000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
  ];

  beforeAll(async () => {
    await prisma.topic.createMany({
      data: temporaryTopics.map((topic) => ({
        ...topic,
        description: 'Temporary analytics test topic.',
        updatedAt: topic.createdAt,
      })),
    });
    await prisma.assessment.createMany({
      data: [tiedLater, tiedEarlier].map((topic, index) => ({
        id: temporaryAssessmentIds[index],
        studentId: seededStudentId,
        topicId: topic.id,
        score: 0,
        type: AssessmentType.PRACTICE,
      })),
    });
  });

  afterAll(async () => {
    await prisma.assessment.deleteMany({ where: { id: { in: temporaryAssessmentIds } } });
    await prisma.topic.deleteMany({
      where: { id: { in: temporaryTopics.map(({ id }) => id) } },
    });
  });

  it('breaks ties by creation date and places topics without assessments last', async () => {
    const summary = await getSummary();

    expect(summary).toMatchObject({
      totalTopics: 8,
      totalAssessments: 52,
      topicsBelowThreshold: 3,
      lowestAverageTopic: {
        id: tiedEarlier.id,
        name: tiedEarlier.name,
        assessmentCount: 1,
        averageScore: 0,
      },
    });
    expect(summary.topics.map(({ id }) => id)).toEqual([
      tiedEarlier.id,
      tiedLater.id,
      topicIds.variables,
      topicIds.operators,
      topicIds.functions,
      topicIds.loops,
      topicIds.conditionals,
      withoutAssessments.id,
    ]);
    expect(summary.topics.at(-1)).toEqual({
      id: withoutAssessments.id,
      name: withoutAssessments.name,
      assessmentCount: 0,
      averageScore: null,
    });
  });

  it('keeps filtered topics without evidence at the end and does not count them as deficient', async () => {
    const summary = await getSummary({ type: 'DIAGNOSTIC' });

    expect(summary.topicsBelowThreshold).toBe(1);
    expect(summary.lowestAverageTopic?.id).toBe(topicIds.loops);
    expect(summary.topics.slice(-3)).toEqual(
      [tiedEarlier, tiedLater, withoutAssessments].map(({ id, name }) => ({
        id,
        name,
        assessmentCount: 0,
        averageScore: null,
      })),
    );
  });

  it('returns null averages and lowest topic for an empty assessment set', async () => {
    const summary = await getSummary({ topicId: withoutAssessments.id });

    expect(summary).toEqual({
      filters: { type: null, topicId: withoutAssessments.id },
      lowScoreThreshold: 60,
      totalStudents: 10,
      totalTopics: 8,
      totalAssessments: 0,
      averageScore: null,
      assessmentsBelowThreshold: 0,
      topicsBelowThreshold: 0,
      lowestAverageTopic: null,
      topics: [
        {
          id: withoutAssessments.id,
          name: withoutAssessments.name,
          assessmentCount: 0,
          averageScore: null,
        },
      ],
    });
  });

  it('returns an empty set when the combined filters match no assessments', async () => {
    const summary = await getSummary({ type: 'DIAGNOSTIC', topicId: tiedEarlier.id });

    expect(summary).toMatchObject({
      totalAssessments: 0,
      averageScore: null,
      assessmentsBelowThreshold: 0,
      topicsBelowThreshold: 0,
      lowestAverageTopic: null,
      topics: [{ id: tiedEarlier.id, assessmentCount: 0, averageScore: null }],
    });
  });
});
