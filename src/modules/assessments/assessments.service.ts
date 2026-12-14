import { prisma } from '../../database/prisma.js';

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
