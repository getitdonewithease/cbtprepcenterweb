import { COMPULSORY_SUBJECT, departmentSubjects } from "@/features/exams";
import { completeProfileApi } from "../api/completeProfileApi";
import type { StudentProfile } from "../types/completeProfileTypes";
import type { CompleteProfileValues } from "../utils/completeProfileSchema";

/** What a new Google student answers after signing up, and how it is saved. */

export const SAVE_FAILED = "We couldn't save your answers. Check your connection and try again.";

/** The top choice, "6+", is stored as 6. */
const hoursOf = (value: string) => (value ? parseInt(value, 10) : null);

export const valuesOf = (profile: StudentProfile): CompleteProfileValues => {
  const offered = departmentSubjects[profile.stream] ?? [];
  const electives = profile.subjects.filter((s) => s !== COMPULSORY_SUBJECT && offered.includes(s)).slice(0, 3);
  return {
    stream: profile.stream,
    electives,
    hardestSubject: [COMPULSORY_SUBJECT, ...electives].includes(profile.hardestSubject) ? profile.hardestSubject : "",
    university: profile.university,
    course: profile.course,
    targetScore: profile.targetScore === null ? "" : String(profile.targetScore),
    studyHours: profile.studyHours === null ? "" : profile.studyHours >= 6 ? "6+" : String(profile.studyHours),
  };
};

export const completeProfileService = {
  getProfile: () => completeProfileApi.fetchProfile(),

  /** Saved as soon as they are chosen, so a student who leaves early can still start a test. */
  async saveSubjects(profile: StudentProfile, values: CompleteProfileValues): Promise<void> {
    try {
      await completeProfileApi.updateStudent({
        firstName: profile.firstName,
        lastName: profile.lastName,
        avatar: profile.avatar,
        department: values.stream,
        courses: [COMPULSORY_SUBJECT, ...values.electives],
      });
    } catch {
      throw new Error(SAVE_FAILED);
    }
  },

  /** The target is sent only when given: until then the app uses its own default. */
  async saveGoal(values: CompleteProfileValues): Promise<void> {
    try {
      await completeProfileApi.updateStudyProfile({
        hardestSubject: values.hardestSubject || null,
        universityOfChoice: values.university || null,
        courseOfChoice: values.course || null,
        studyHoursPerDay: hoursOf(values.studyHours),
      });
      if (values.targetScore.trim()) await completeProfileApi.updateTargetScore(Number(values.targetScore));
    } catch {
      throw new Error(SAVE_FAILED);
    }
  },
};
