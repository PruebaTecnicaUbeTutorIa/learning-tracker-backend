import { prisma } from '../../database/prisma.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { AnalyticsSummary, TopicPerformance } from './analytics.types.js';
import type { AnalyticsFilters } from './analytics.validator.js';

export const LOW_SCORE_THRESHOLD = 60;

interface RankedTopic {
  position: number;
  exactAverage: number | null;
  performance: TopicPerformance;
}

function compareRankedTopics(left: RankedTopic, right: RankedTopic): number {
  if (left.exactAverage === null || right.exactAverage === null) {
    if (left.exactAverage === right.exactAverage) {
      return left.position - right.position;
    }
    return left.exactAverage === null ? 1 : -1;
  }
  return left.exactAverage - right.exactAverage || left.position - right.position;
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function getAnalyticsSummary(
  filters: AnalyticsFilters,
): Promise<AnalyticsSummary | null> {
  const assessmentWhere: Prisma.AssessmentWhereInput = {
    type: filters.type,
    topicId: filters.topicId,
  };

  const [totalStudents, totalTopics, topics, overall, assessmentsBelowThreshold, topicGroups] =
    await Promise.all([
      prisma.student.count(),
      prisma.topic.count(),
      prisma.topic.findMany({
        where: filters.topicId === undefined ? {} : { id: filters.topicId },
        select: { id: true, name: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
      prisma.assessment.aggregate({
        where: assessmentWhere,
        _count: { _all: true },
        _avg: { score: true },
      }),
      prisma.assessment.count({
        where: { ...assessmentWhere, score: { lt: LOW_SCORE_THRESHOLD } },
      }),
      prisma.assessment.groupBy({
        by: ['topicId'],
        where: assessmentWhere,
        _count: { _all: true },
        _sum: { score: true },
      }),
    ]);

  const statsByTopic = new Map(topicGroups.map((group) => [group.topicId, group]));

  const rankedTopics = topics
    .map((topic, position): RankedTopic => {
      const stats = statsByTopic.get(topic.id);
      const assessmentCount = stats?._count._all ?? 0;
      const exactAverage = assessmentCount > 0 ? (stats?._sum.score ?? 0) / assessmentCount : null;

      return {
        position,
        exactAverage,
        performance: {
          id: topic.id,
          name: topic.name,
          assessmentCount,
          averageScore: exactAverage === null ? null : roundScore(exactAverage),
        },
      };
    })
    .sort(compareRankedTopics);

  if (filters.topicId !== undefined && topics.length === 0) {
    return null;
  }

  const lowestRanked = rankedTopics[0];
  const overallAverage = overall._avg.score;

  return {
    filters: { type: filters.type ?? null, topicId: filters.topicId ?? null },
    lowScoreThreshold: LOW_SCORE_THRESHOLD,
    totalStudents,
    totalTopics,
    totalAssessments: overall._count._all,
    averageScore: overallAverage === null ? null : roundScore(overallAverage),
    assessmentsBelowThreshold,
    topicsBelowThreshold: rankedTopics.filter(
      ({ exactAverage }) => exactAverage !== null && exactAverage < LOW_SCORE_THRESHOLD,
    ).length,
    lowestAverageTopic:
      lowestRanked && lowestRanked.exactAverage !== null ? lowestRanked.performance : null,
    topics: rankedTopics.map(({ performance }) => performance),
  };
}
