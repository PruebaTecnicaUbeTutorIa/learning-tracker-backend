import { prisma } from '../../database/prisma.js';
import {
  calculateAverage,
  classifyPerformance,
  type PerformanceLevel,
} from './recommendations.rules.js';

export interface TopicRecommendation {
  topicId: string;
  topicName: string;
  assessmentCount: number;
  average: number | null;
  level: PerformanceLevel;
  levelLabel: string;
  recommendation: string;
}

export interface StudentRecommendations {
  studentId: string;
  topics: TopicRecommendation[];
}

/** Returns `null` when the student does not exist. Uses two queries. */
export async function getStudentRecommendations(
  studentId: string,
): Promise<StudentRecommendations | null> {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true },
  });
  if (!student) {
    return null;
  }

  const topics = await prisma.topic.findMany({
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      assessments: { where: { studentId }, select: { score: true } },
    },
  });

  return {
    studentId: student.id,
    topics: topics.map((topic) => {
      const average = calculateAverage(topic.assessments.map((assessment) => assessment.score));
      return {
        topicId: topic.id,
        topicName: topic.name,
        assessmentCount: topic.assessments.length,
        average,
        ...classifyPerformance(average),
      };
    }),
  };
}
