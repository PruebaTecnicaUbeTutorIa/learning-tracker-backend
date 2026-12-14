import { prisma } from '../../database/prisma.js';

export function listTopics() {
  return prisma.topic.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
}
