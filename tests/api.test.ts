import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { errorHandler } from '../src/middlewares/error-handler.js';

const studentId = '10000000-0000-4000-8000-000000000001';
const topicId = '20000000-0000-4000-8000-000000000001';
const assessmentId = '30000000-0000-4000-8000-000000000001';
const absentId = '99999999-9999-4999-8999-999999999999';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

interface Topic {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface Assessment {
  id: string;
  studentId: string;
  topicId: string;
  score: number;
  type: 'DIAGNOSTIC' | 'PRACTICE' | 'REINFORCEMENT';
  createdAt: string;
  updatedAt: string;
  student: Pick<Student, 'id' | 'firstName' | 'lastName' | 'email'>;
  topic: Pick<Topic, 'id' | 'name' | 'description'>;
}

describe('health and HTTP errors', () => {
  it('returns exactly the health status and configurable CORS header', async () => {
    const response = await request(app).get('/api/health').expect(200);

    expect(response.body).toEqual({ data: { status: 'ok' } });
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('returns ROUTE_NOT_FOUND for an unknown route', async () => {
    const response = await request(app).get('/api/unknown').expect(404);

    expect(response.body).toEqual({
      error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' },
    });
  });

  it('returns INVALID_JSON for malformed JSON before routing', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":')
      .expect(400);

    expect(response.body).toEqual({
      error: { code: 'INVALID_JSON', message: 'Invalid JSON body' },
    });
  });

  it('does not expose unexpected internal errors', async () => {
    const failingApp = express();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    failingApp.get('/failure', () => {
      throw new Error('Sensitive database details');
    });
    failingApp.use(errorHandler);

    try {
      const response = await request(failingApp).get('/failure').expect(500);
      expect(response.body).toEqual({
        error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
      });
      expect(response.text).not.toContain('Sensitive database details');
    } finally {
      consoleSpy.mockRestore();
    }
  });
});

describe('students endpoints', () => {
  it('lists ten students ordered by first name and last name', async () => {
    const response = await request(app).get('/api/students').expect(200);
    const students = (response.body as { data: Student[] }).data;

    expect(students).toHaveLength(10);
    expect(students).toContainEqual({
      id: studentId,
      firstName: 'Valentina',
      lastName: 'Navarro',
      email: 'valentina.navarro@example.com',
      createdAt: '2026-01-05T10:00:00.000Z',
      updatedAt: '2026-01-05T10:00:00.000Z',
    });
    expect(students.map(({ firstName, lastName }) => `${firstName}|${lastName}`)).toEqual(
      students.map(({ firstName, lastName }) => `${firstName}|${lastName}`).sort(),
    );
  });

  it.each([
    ['first name', 'valentina', studentId],
    ['last name', 'NAVARRO', studentId],
    ['email', 'valentina.navarro@', studentId],
  ])('searches students by %s without case sensitivity', async (_field, search, expectedId) => {
    const response = await request(app).get('/api/students').query({ search }).expect(200);
    const students = (response.body as { data: Student[] }).data;

    expect(students.map(({ id }) => id)).toEqual([expectedId]);
  });

  it.each(['%', '_', '\\', 'valentina_'])(
    'treats LIKE wildcard %s as literal text',
    async (search) => {
      const response = await request(app).get('/api/students').query({ search }).expect(200);

      expect(response.body).toEqual({ data: [] });
    },
  );

  it('trims external spaces from the search term', async () => {
    const response = await request(app)
      .get('/api/students')
      .query({ search: '  Valentina  ' })
      .expect(200);

    expect((response.body as { data: Student[] }).data.map(({ id }) => id)).toEqual([studentId]);
  });

  it('returns an empty list when no student matches', async () => {
    const response = await request(app)
      .get('/api/students')
      .query({ search: 'no-such-student' })
      .expect(200);

    expect(response.body).toEqual({ data: [] });
  });

  it.each([undefined, '', '   '])('keeps the existing list when search is %s', async (search) => {
    const response = await request(app)
      .get('/api/students')
      .query(search === undefined ? {} : { search })
      .expect(200);
    const students = (response.body as { data: Student[] }).data;

    expect(students).toHaveLength(10);
    expect(students.map(({ firstName, lastName }) => `${firstName}|${lastName}`)).toEqual(
      students.map(({ firstName, lastName }) => `${firstName}|${lastName}`).sort(),
    );
  });

  it('rejects repeated search parameters', async () => {
    const response = await request(app)
      .get('/api/students?search=Valentina&search=Mateo')
      .expect(400);

    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns an existing student', async () => {
    const response = await request(app).get(`/api/students/${studentId}`).expect(200);

    expect((response.body as { data: Student }).data).toMatchObject({
      id: studentId,
      firstName: 'Valentina',
      lastName: 'Navarro',
      email: 'valentina.navarro@example.com',
    });
  });

  it('validates a malformed UUID', async () => {
    const response = await request(app).get('/api/students/not-a-uuid').expect(400);

    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns NOT_FOUND for an absent UUID', async () => {
    const response = await request(app).get(`/api/students/${absentId}`).expect(404);

    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Student not found' },
    });
  });
});

describe('topics endpoint', () => {
  it('lists the five Spanish topics ordered by creation date', async () => {
    const response = await request(app).get('/api/topics').expect(200);
    const topics = (response.body as { data: Topic[] }).data;

    expect(topics).toHaveLength(5);
    expect(topics.map(({ name }) => name)).toEqual([
      'Variables y tipos de datos',
      'Operadores',
      'Estructuras condicionales',
      'Estructuras repetitivas',
      'Funciones',
    ]);
    expect(topics[0]).toEqual({
      id: topicId,
      name: 'Variables y tipos de datos',
      description: 'Declaración de variables y uso de tipos de datos primitivos.',
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z',
    });
    expect(topics.map(({ createdAt }) => createdAt)).toEqual(
      topics.map(({ createdAt }) => createdAt).sort(),
    );
  });
});

describe('assessments endpoints', () => {
  it('lists fifty assessments in descending date order with both relations', async () => {
    const response = await request(app).get('/api/assessments').expect(200);
    const assessments = (response.body as { data: Assessment[] }).data;

    expect(assessments).toHaveLength(50);
    expect(assessments.map(({ createdAt }) => createdAt)).toEqual(
      assessments
        .map(({ createdAt }) => createdAt)
        .sort()
        .reverse(),
    );
    expect(assessments).toContainEqual(
      expect.objectContaining({
        id: assessmentId,
        score: 80,
        type: 'DIAGNOSTIC',
        student: {
          id: studentId,
          firstName: 'Valentina',
          lastName: 'Navarro',
          email: 'valentina.navarro@example.com',
        },
        topic: {
          id: topicId,
          name: 'Variables y tipos de datos',
          description: 'Declaración de variables y uso de tipos de datos primitivos.',
        },
      }),
    );
    expect(assessments.map(({ score }) => score)).toEqual(expect.arrayContaining([0, 60, 80, 100]));
    expect(new Set(assessments.map(({ type }) => type))).toEqual(
      new Set(['DIAGNOSTIC', 'PRACTICE', 'REINFORCEMENT']),
    );
  });

  it('returns an existing assessment with selected student and topic fields', async () => {
    const response = await request(app).get(`/api/assessments/${assessmentId}`).expect(200);
    const assessment = (response.body as { data: Assessment }).data;

    expect(assessment).toMatchObject({
      id: assessmentId,
      studentId,
      topicId,
      score: 80,
      type: 'DIAGNOSTIC',
      createdAt: '2026-02-01T10:00:00.000Z',
      student: { id: studentId, firstName: 'Valentina', lastName: 'Navarro' },
      topic: { id: topicId, name: 'Variables y tipos de datos' },
    });
    expect(assessment.student).not.toHaveProperty('createdAt');
    expect(assessment.topic).not.toHaveProperty('createdAt');
  });

  it('validates a malformed UUID', async () => {
    const response = await request(app).get('/api/assessments/not-a-uuid').expect(400);

    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns NOT_FOUND for an absent UUID', async () => {
    const response = await request(app).get(`/api/assessments/${absentId}`).expect(404);

    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Assessment not found' },
    });
  });
});
