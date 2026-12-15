import { prisma } from '../../database/prisma.js';
import { AppError } from '../../utils/app-error.js';
import type { CreateAssessmentInput } from './assessments.validator.js';

const assessmentRelations = {
  student: {
    select: { id: true, firstName: true, lastName: true, email: true },
  },
  topic: {
    select: { id: true, name: true, description: true },
  },
} as const;

export function listAssessments() {
  return prisma.assessment.findMany({
    include: assessmentRelations,
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
  });
}

export function findAssessment(id: string) {
  return prisma.assessment.findUnique({ where: { id }, include: assessmentRelations });
}

export async function createAssessment(input: CreateAssessmentInput) {
  const [student, topic] = await Promise.all([
    prisma.student.findUnique({ where: { id: input.studentId }, select: { id: true } }),
    prisma.topic.findUnique({ where: { id: input.topicId }, select: { id: true } }),
  ]);

  if (!student) {
    throw new AppError(404, 'NOT_FOUND', 'Student not found');
  }

  if (!topic) {
    throw new AppError(404, 'NOT_FOUND', 'Topic not found');
  }

  return prisma.assessment.create({
    data: input,
    include: assessmentRelations,
  });
}
