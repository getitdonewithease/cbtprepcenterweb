import api from "@/core/api/httpClient";
import { DashboardCards, PrepareTestPayload } from "../types/dashboardTypes";

export const fetchDashboardCards = async (): Promise<DashboardCards> => {
  const res = await api.get("/api/v1/dashboard/students/cards");
  if (res.data?.isSuccess && res.data.value) {
    return res.data.value as DashboardCards;
  }
  throw new Error(res.data?.message || "Failed to fetch dashboard cards");
};

export const fetchUserProfile = async () => {
  const res = await api.get("/api/v1/students/me");
  if (res.data?.isSuccess && res.data.value) {
    return {
      ...res.data.value,
      studentId: res.data.value.studentId?.value || res.data.value.studentId,
    };
  }
  throw new Error(res.data?.message || "Failed to fetch user profile");
};

export const fetchRecentTests = async () => {
  const res = await api.get("/api/v1/dashboard/students/test-performance", {
    params: {
      pageNumber: 1,
      // The dashboard lists five; the rest feed the subject bars and the days marked in the month
      pageSize: 10,
    },
  });
  if (res.data?.isSuccess && res.data.value?.testPerformances?.items) {
    const testPerformances = res.data.value.testPerformances.items;
    return testPerformances.map((test) => {
      const { testPerformanceModel, testSubjectPerformances } = test;
      return {
        testId: testPerformanceModel.cbtSessionId,
        practiceTestType: testPerformanceModel.practiceTestType,
        dateTaken: testPerformanceModel.dateTaken,
        durationUsed: testPerformanceModel.durationUsed,
        averageSpeed: testPerformanceModel.averageSpeed,
        numberOfCorrectAnswers: testPerformanceModel.numberOfCorrectAnswers,
        numberOfQuestionsAttempted: testPerformanceModel.numberOfQuestionsAttempted,
        numberOfQuestions: testPerformanceModel.numberOfQuestions,
        maxScore: testPerformanceModel.maxScore,
        totalScorePercentage: testPerformanceModel.totalScorePercentage,
        subjects: testSubjectPerformances.map((subject) => ({
          name: subject.subject.charAt(0).toUpperCase() + subject.subject.slice(1),
          score: subject.score,
          scorePercentage: subject.scorePercentage,
        })),
      };
    });
  }
  throw new Error(res.data?.message || "Failed to fetch recent tests");
};

export const fetchSubjectPerformance = async () => {
  const res = await api.get("/api/v1/dashboard/students/aggregate-performance");
  if (res.data?.isSuccess && res.data.value?.subjectsPerformanceAnalysis) {
    return res.data.value.subjectsPerformanceAnalysis;
  }
  throw new Error(res.data?.message || "Failed to fetch subject performance");
};

export const fetchLowConfidenceTopics = async () => {
  const res = await api.get(
    "/api/v1/students/me/confidences?confidenceLevel=All",
  );
  if (res.data?.isSuccess && res.data.value?.confidences) {
    return res.data.value.confidences;
  }
  throw new Error(res.data?.message || "Failed to fetch topic confidences");
};

export const prepareTest = async (options: PrepareTestPayload) => {
  const normalizedCourses: Record<string, number> = {};
  if (options.courses) {
    Object.entries(options.courses).forEach(([subject, count]) => {
      normalizedCourses[subject.toLowerCase().trim()] = count;
    });
  }
  const payload: PrepareTestPayload = {
    ...options,
    courses: normalizedCourses,
  };
  const res = await api.post("/api/v1/questions/", payload);
  if (res.data?.isSuccess && res.data.value?.cbtSessionId) {
    return res.data.value.cbtSessionId;
  }
  throw new Error(res.data?.message || "Failed to prepare questions");
};

export const fetchTestConfiguration = async (cbtSessionId: string) => {
  const res = await api.get(`/api/v1/cbtsessions/configuration/${cbtSessionId}`);
  if (res.data?.isSuccess && res.data.value) {
    return res.data.value;
  }
  throw new Error(res.data?.message || "Failed to fetch test configuration");
}; 