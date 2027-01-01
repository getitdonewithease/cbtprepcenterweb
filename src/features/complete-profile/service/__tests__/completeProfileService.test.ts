import { beforeEach, describe, expect, it, vi } from "vitest";
import { completeProfileApi } from "../../api/completeProfileApi";
import type { StudentProfile } from "../../types/completeProfileTypes";
import { completeProfileSchema, type CompleteProfileValues } from "../../utils/completeProfileSchema";
import { SAVE_FAILED, completeProfileService, valuesOf } from "../completeProfileService";

vi.mock("../../api/completeProfileApi", () => ({
  completeProfileApi: { fetchProfile: vi.fn(), updateStudent: vi.fn(), updateStudyProfile: vi.fn(), updateTargetScore: vi.fn() },
}));

const profile: StudentProfile = {
  firstName: "Amina",
  lastName: "Bello",
  avatar: "a.png",
  stream: "Science",
  subjects: ["english", "mathematics", "physics", "chemistry"],
  hardestSubject: "physics",
  university: "Covenant University",
  course: "Law",
  targetScore: 300,
  studyHours: 6,
};

const values = (changes: Partial<CompleteProfileValues> = {}): CompleteProfileValues => ({ ...valuesOf(profile), ...changes });

describe("completeProfileService", () => {
  beforeEach(() => vi.resetAllMocks());

  it("fills the form from what is already saved", () => {
    expect(valuesOf(profile)).toEqual({
      stream: "Science",
      electives: ["mathematics", "physics", "chemistry"],
      hardestSubject: "physics",
      university: "Covenant University",
      course: "Law",
      targetScore: "300",
      studyHours: "6+",
    });
  });

  it("starts empty for a new account, with no target filled in", () => {
    const fresh = valuesOf({ ...profile, stream: "", subjects: [], hardestSubject: "", university: "", course: "", targetScore: null, studyHours: null });
    expect(fresh).toEqual({ stream: "", electives: [], hardestSubject: "", university: "", course: "", targetScore: "", studyHours: "" });
  });

  it("saves the stream and subjects, keeping the name and photo from Google", async () => {
    await completeProfileService.saveSubjects(profile, values({ electives: ["biology", "physics", "chemistry"] }));
    expect(completeProfileApi.updateStudent).toHaveBeenCalledWith({
      firstName: "Amina",
      lastName: "Bello",
      avatar: "a.png",
      department: "Science",
      courses: ["english", "biology", "physics", "chemistry"],
    });
  });

  it("saves every goal answer", async () => {
    await completeProfileService.saveGoal(values());
    expect(completeProfileApi.updateStudyProfile).toHaveBeenCalledWith({
      hardestSubject: "physics",
      universityOfChoice: "Covenant University",
      courseOfChoice: "Law",
      studyHoursPerDay: 6,
    });
    expect(completeProfileApi.updateTargetScore).toHaveBeenCalledWith(300);
  });

  it("sends blanks as nothing, and no target the student didn't choose", async () => {
    await completeProfileService.saveGoal(values({ hardestSubject: "", university: "", course: "", studyHours: "", targetScore: "" }));
    expect(completeProfileApi.updateStudyProfile).toHaveBeenCalledWith({
      hardestSubject: null,
      universityOfChoice: null,
      courseOfChoice: null,
      studyHoursPerDay: null,
    });
    expect(completeProfileApi.updateTargetScore).not.toHaveBeenCalled();
  });

  it("says plainly when saving fails", async () => {
    vi.mocked(completeProfileApi.updateStudyProfile).mockRejectedValue(new Error("Body.StudyHoursPerDay"));
    await expect(completeProfileService.saveGoal(values())).rejects.toThrow(SAVE_FAILED);
  });

  it("needs three subjects, and a target from 100 to 400 only if one is given", () => {
    const passes = (changes: Partial<CompleteProfileValues>) => completeProfileSchema.safeParse(values(changes)).success;
    expect(passes({ electives: ["physics"] })).toBe(false);
    expect(passes({ targetScore: "" })).toBe(true);
    expect(passes({ targetScore: "99" })).toBe(false);
    expect(passes({ targetScore: "401" })).toBe(false);
  });
});
