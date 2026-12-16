import { prisma } from '../../database/prisma.js';

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function listStudents(search?: string) {
  const escapedSearch = search ? escapeLikePattern(search) : undefined;

  return prisma.student.findMany({
    where: escapedSearch
      ? {
          OR: [
            { firstName: { contains: escapedSearch, mode: 'insensitive' } },
            { lastName: { contains: escapedSearch, mode: 'insensitive' } },
            { email: { contains: escapedSearch, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }, { id: 'asc' }],
  });
}

export function findStudent(id: string) {
  return prisma.student.findUnique({ where: { id } });
}
