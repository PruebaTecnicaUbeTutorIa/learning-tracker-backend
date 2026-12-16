import { prisma } from '../../database/prisma.js';

export function listStudents(search?: string) {
  return prisma.student.findMany({
    where: search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }, { id: 'asc' }],
  });
}

export function findStudent(id: string) {
  return prisma.student.findUnique({ where: { id } });
}
