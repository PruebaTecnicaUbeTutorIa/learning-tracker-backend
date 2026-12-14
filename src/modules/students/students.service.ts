import { prisma } from '../../database/prisma.js';

export function listStudents() {
  return prisma.student.findMany({
    orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }, { id: 'asc' }],
  });
}

export function findStudent(id: string) {
  return prisma.student.findUnique({ where: { id } });
}
