import type { AssessmentType } from '../../generated/prisma/client.js';

export interface TopicPerformance {
  id: string;
  name: string;
  assessmentCount: number;
  averageScore: number | null;
}

export interface AnalyticsSummary {
  filters: {
    type: AssessmentType | null;
    topicId: string | null;
  };
  lowScoreThreshold: number;
  totalStudents: number;
  totalTopics: number;
  totalAssessments: number;
  averageScore: number | null;
  assessmentsBelowThreshold: number;
  topicsBelowThreshold: number;
  lowestAverageTopic: TopicPerformance | null;
  topics: TopicPerformance[];
}
