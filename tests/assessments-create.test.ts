import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/database/prisma.js';

const studentId = '10000000-0000-4000-8000-000000000001';
const topicId = '20000000-0000-4000-8000-000000000001';
const absentId = '99999999-9999-4999-8999-999999999999';

interface CreatedAssessmentResponse {
  data: {
    id: string;
    studentId: string;
    topicId: string;
    score: number;
    type: 'DIAGNOSTIC' | 'PRACTICE' | 'REINFORCEMENT';
    createdAt: string;
    updatedAt: string;
    student: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
    topic: {
      id: string;
      name: string;
      description: string;
    };
  };
}

const createdIds: string[] = [];

describe('POST /api/assessments', () => {
  afterEach(async () => {
    if (createdIds.length > 0) {
      await prisma.assessment.deleteMany({
        where: { id: { in: createdIds.splice(0, createdIds.length) } },
      });
    }
  });

  it('creates an assessment with score 85 and returns 201 with relations', async () => {
    const response = await request(app)
      .post('/api/assessments')
      .send({
        studentId,
        topicId,
        score: 85,
        type: 'PRACTICE',
      })
      .expect(201);

    const { data } = response.body as CreatedAssessmentResponse;
    createdIds.push(data.id);

    expect(data).toMatchObject({
      studentId,
      topicId,
      score: 85,
      type: 'PRACTICE',
      student: {
        id: studentId,
        firstName: 'Valentina',
        lastName: 'Navarro',
        email: 'valentina.navarro@example.com',
      },
      topic: {
        id: topicId,
        name: 'Variables y tipos de datos',
      },
    });
    expect(typeof data.id).toBe('string');
    expect(Number.isNaN(Date.parse(data.createdAt))).toBe(false);

    const persisted = await request(app).get(`/api/assessments/${data.id}`).expect(200);
    expect((persisted.body as CreatedAssessmentResponse).data.id).toBe(data.id);
  });

  it.each([
    { score: 0, type: 'DIAGNOSTIC' as const },
    { score: 100, type: 'REINFORCEMENT' as const },
  ])('accepts boundary score $score with type $type', async ({ score, type }) => {
    const response = await request(app)
      .post('/api/assessments')
      .send({ studentId, topicId, score, type })
      .expect(201);

    const { data } = response.body as CreatedAssessmentResponse;
    createdIds.push(data.id);

    expect(data.score).toBe(score);
    expect(data.type).toBe(type);
  });

  it.each([
    { label: 'negative score', payload: { studentId, topicId, score: -1, type: 'PRACTICE' } },
    { label: 'score above 100', payload: { studentId, topicId, score: 101, type: 'PRACTICE' } },
    { label: 'decimal score', payload: { studentId, topicId, score: 85.5, type: 'PRACTICE' } },
    { label: 'string score', payload: { studentId, topicId, score: '85', type: 'PRACTICE' } },
    { label: 'invalid type', payload: { studentId, topicId, score: 85, type: 'EXAM' } },
    {
      label: 'invalid studentId',
      payload: { studentId: 'bad-id', topicId, score: 85, type: 'PRACTICE' },
    },
    {
      label: 'invalid topicId',
      payload: { studentId, topicId: 'bad-id', score: 85, type: 'PRACTICE' },
    },
    { label: 'missing studentId', payload: { topicId, score: 85, type: 'PRACTICE' } },
    { label: 'missing topicId', payload: { studentId, score: 85, type: 'PRACTICE' } },
    { label: 'missing score', payload: { studentId, topicId, type: 'PRACTICE' } },
    { label: 'missing type', payload: { studentId, topicId, score: 85 } },
    { label: 'empty body', payload: {} },
  ])('rejects $label with 400 VALIDATION_ERROR', async ({ payload }) => {
    const response = await request(app).post('/api/assessments').send(payload).expect(400);

    expect(response.body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid assessment payload',
      },
    });
  });

  it('ignores extra fields and persists only validated assessment fields', async () => {
    const customId = '99999999-1111-4111-8111-999999999999';
    const response = await request(app)
      .post('/api/assessments')
      .send({
        id: customId,
        studentId,
        topicId,
        score: 72,
        type: 'PRACTICE',
      })
      .expect(201);

    const { data } = response.body as CreatedAssessmentResponse;
    createdIds.push(data.id);

    expect(data.id).not.toBe(customId);
    expect(data.score).toBe(72);
  });

  it('rejects malformed JSON on POST /api/assessments with 400 INVALID_JSON', async () => {
    const response = await request(app)
      .post('/api/assessments')
      .set('Content-Type', 'application/json')
      .send('{"studentId":')
      .expect(400);

    expect(response.body).toEqual({
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON body',
      },
    });
  });

  it('returns 404 NOT_FOUND when the student does not exist', async () => {
    const response = await request(app)
      .post('/api/assessments')
      .send({
        studentId: absentId,
        topicId,
        score: 75,
        type: 'DIAGNOSTIC',
      })
      .expect(404);

    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Student not found',
      },
    });
  });

  it('returns 404 NOT_FOUND when the topic does not exist', async () => {
    const response = await request(app)
      .post('/api/assessments')
      .send({
        studentId,
        topicId: absentId,
        score: 75,
        type: 'DIAGNOSTIC',
      })
      .expect(404);

    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Topic not found',
      },
    });
  });
});
