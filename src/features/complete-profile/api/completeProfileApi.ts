import api from "@/core/api/httpClient";
import type { StudentProfile, StudyProfilePayload, UpdateStudentPayload } from "../types/completeProfileTypes";

/** HTTP only: read the new student's profile, and save what they answer. */

export const completeProfileApi = {
  async fetchProfile(): Promise<StudentProfile> {
    const res = await api.get("/api/v1/students/me");
    const data = res.data?.value;
    if (!data) throw new Error("Failed to fetch student profile");
    return {
      firstName: data.firstName || "",
      lastName: data.lastName || "",
      avatar: data.avatar || "",
      stream: data.department || "",
      subjects: Array.isArray(data.courses) ? data.courses.map((c: string) => c.toLowerCase().trim()) : [],
      hardestSubject: data.hardestSubject || "",
      university: data.universityOfChoice || "",
      course: data.courseOfChoice || "",
      targetScore: typeof data.targetScore === "number" ? data.targetScore : null,
      studyHours: typeof data.studyHoursPerDay === "number" ? data.studyHoursPerDay : null,
    };
  },

  async updateStudent(payload: UpdateStudentPayload): Promise<void> {
    await api.put("/api/v1/students", payload);
  },

  async updateStudyProfile(payload: StudyProfilePayload): Promise<void> {
    await api.put("/api/v1/students/me/study-profile", payload);
  },

  async updateTargetScore(targetScore: number): Promise<void> {
    await api.put("/api/v1/students/me/target-score", { targetScore });
  },
};
