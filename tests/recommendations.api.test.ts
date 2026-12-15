import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/database/prisma.js';

const seedStudentId = '10000000-0000-4000-8000-000000000001';
const absentId = '99999999-9999-4999-8999-999999999999';
const emptyStudentId = '10000000-0000-4000-8000-0000000000a1';
const boundaryStudentId = '10000000-0000-4000-8000-0000000000a2';

interface TopicRecommendation {
  topicId: string;
  topicName: string;
  assessmentCount: number;
  average: number | null;
  level: string;
  levelLabel: string;
  recommendation: string;
}

interface RecommendationsBody {
  data: { studentId: string; topics: TopicRecommendation[] };
}

async function cleanup() {
  await prisma.assessment.deleteMany({
    where: { studentId: { in: [emptyStudentId, boundaryStudentId] } },
  });
  await prisma.student.deleteMany({ where: { id: { in: [emptyStudentId, boundaryStudentId] } } });
}

describe('GET /api/students/:id/recommendations', () => {
  beforeAll(async () => {
    await cleanup();
    await prisma.student.createMany({
      data: [
        { id: emptyStudentId, firstName: 'Sin', lastName: 'Evaluaciones', email: 'sin@test.dev' },
        { id: boundaryStudentId, firstName: 'Limite', lastName: 'Notas', email: 'limite@test.dev' },
      ],
    });
    const topics = await prisma.topic.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
    const scoresByTopic: number[][] = [[0], [60], [59, 60], [80], [100, 100, 99]];
    await prisma.assessment.createMany({
      data: topics.flatMap((topic, index) =>
        (scoresByTopic[index] ?? []).map((score) => ({
          studentId: boundaryStudentId,
          topicId: topic.id,
          score,
          type: 'PRACTICE' as const,
        })),
      ),
    });
  });

  afterAll(cleanup);

  it('returns every topic with count, unrounded average, level and recommendation', async () => {
    const response = await request(app)
      .get(`/api/students/${seedStudentId}/recommendations`)
      .expect(200);
    const body = response.body as RecommendationsBody;
    const assessments = (
      (await request(app).get('/api/assessments').expect(200)).body as {
        data: { studentId: string; topicId: string; score: number }[];
      }
    ).data.filter((assessment) => assessment.studentId === seedStudentId);

    expect(body.data.studentId).toBe(seedStudentId);
    expect(body.data.topics).toHaveLength(5);
    for (const topic of body.data.topics) {
      const scores = assessments.filter((a) => a.topicId === topic.topicId).map((a) => a.score);
      expect(topic.assessmentCount).toBe(scores.length);
      expect(topic.average).toBe(
        scores.length === 0 ? null : scores.reduce((sum, s) => sum + s, 0) / scores.length,
      );
      expect(topic.recommendation.length).toBeGreaterThan(0);
    }
    expect(body.data.topics.some((topic) => topic.level === 'NO_EVIDENCE')).toBe(true);
  });

  it('keeps topics in creation order, matching /api/topics', async () => {
    const topics = (await request(app).get('/api/topics').expect(200)).body as {
      data: { id: string }[];
    };
    const body = (
      await request(app).get(`/api/students/${seedStudentId}/recommendations`).expect(200)
    ).body as RecommendationsBody;

    expect(body.data.topics.map((topic) => topic.topicId)).toEqual(
      topics.data.map((topic) => topic.id),
    );
  });

  it('applies the 0, 60, 80 and 100 boundaries without rounding', async () => {
    const body = (
      await request(app).get(`/api/students/${boundaryStudentId}/recommendations`).expect(200)
    ).body as RecommendationsBody;

    expect(body.data.topics.map((topic) => [topic.average, topic.level])).toEqual([
      [0, 'NEEDS_REINFORCEMENT'],
      [60, 'NEEDS_PRACTICE'],
      [59.5, 'NEEDS_REINFORCEMENT'],
      [80, 'ADEQUATE_MASTERY'],
      [(100 + 100 + 99) / 3, 'ADEQUATE_MASTERY'],
    ]);
  });

  it('returns null averages and diagnostic recommendations for a student without assessments', async () => {
    const body = (
      await request(app).get(`/api/students/${emptyStudentId}/recommendations`).expect(200)
    ).body as RecommendationsBody;

    expect(body.data.topics).toHaveLength(5);
    for (const topic of body.data.topics) {
      expect(topic).toMatchObject({
        assessmentCount: 0,
        average: null,
        level: 'NO_EVIDENCE',
        levelLabel: 'Sin evidencia',
      });
      expect(topic.recommendation).toContain('diagnóstica');
    }
  });

  it('returns 404 for a student that does not exist', async () => {
    const response = await request(app)
      .get(`/api/students/${absentId}/recommendations`)
      .expect(404);

    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Student not found' } });
  });

  it('returns 400 for a malformed student id', async () => {
    const response = await request(app).get('/api/students/not-a-uuid/recommendations').expect(400);

    expect((response.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR');
  });
});
