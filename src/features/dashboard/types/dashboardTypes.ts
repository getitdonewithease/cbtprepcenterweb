export interface UserProfile {
  courses: string[];
  studentId: string;
  firstName: string;
  lastName?: string;
  email?: string;
  avatar?: string;
  totalScore: number;
  totalNumberOfTestTaken: number;
  hasJoinedLeaderboard: boolean;
  isPremium?: boolean;
  rank?: number;
  totalAverageSpeed?: string;
  planName?: string;
  /** UTME target out of 400, set at sign-up (defaults to 250 on the backend). */
  targetScore?: number;
}

export interface SubjectPerformance {
  subjectName: string;
  percentage: number;
}

export interface SubjectPerformanceDetail {
  subject: string;
  score: number;
  accuracy: number;
  speed: number;
  weakTopics: Array<{
    name: string;
    score: number;
  }>;
}

export interface TopicConfidence {
  topicId: string;
  topicName: string;
  subjectName: string;
  /** Answers in this topic, and how many were right (the API measures a topic after 6). */
  numberOfTopicQuestionAttempted: number;
  numberOfTopicQuestionCorrect: number;
  /** Share right, 0 to 100. */
  confidenceLevelValue: number;
  confidenceLevel: "Low" | "Medium" | "High" | string;
  /** Questions a topic test can draw from on this plan (on Standard, for a free student). */
  questionsAvailable: number;
  /** The passages those questions belong to; null for a topic without passages. */
  passagesAvailable: number | null;
}

/** What "Practise <topic>" needs to set up a test on it. */
export interface TopicToPractise {
  topicId: string;
  /** As the student reads it, e.g. "Algebra". */
  topic: string;
  /** The course key the API uses, e.g. "mathematics". */
  course: string;
  questionsAvailable: number;
  passagesAvailable: number | null;
}

export interface RecentTest {
  testId: string;
  dateTaken: string;
  practiceTestType: PracticeTestType;
  subjects: {
    name: string;
    score: number;
    scorePercentage: number;
  }[];
  totalScorePercentage: number;
  numberOfCorrectAnswers: number;
  numberOfQuestionsAttempted: number;
  averageSpeed: string;
  maxScore: number;
}

export interface TestConfig {
  cbtSessionId: string;
  preparedQuestion: any; // Define this more strictly if possible
  duration: string;
  totalQuestionsCount: number;
  status: number;
}

export interface QuickStat {
  label: string;
  value: string | number;
  icon: React.ReactNode;
} 

export interface PerformanceStreakDay {
  day: number;
  completed: boolean;
}

/**
 * Scores (average, best, last, improvement) come from standard and mock tests only;
 * accuracy, speed and tests completed count every test.
 */
export interface DashboardCards {
  averageScore: number;
  accuracy: number;
  numberOfTestCompleted: number;
  averageSpeed: number;
  bestScorePercentage: number;
  lastTestScore: number | null;
  improvementRate: number | null;
  rank: number | null;
  /** Standard and mock tests the scores come from; 0 means there is no score yet. Absent before the API sends it. */
  numberOfScoredTests?: number;
}

export enum PracticeTestType {
  Custom = 1,
  Standard,
  Mock,
}

export interface PrepareTestPayload {
  duration: string;
  courses: Record<string, number>;
  practiceTestType: PracticeTestType;
  /** A test on one topic, in one subject. For a passage topic the subject's number is whole passages. */
  topicId?: string;
}
