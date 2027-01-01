/** What the API holds about the student, with blanks for anything not answered yet. */
export interface StudentProfile {
  firstName: string;
  lastName: string;
  avatar: string;
  stream: string;
  subjects: string[];
  hardestSubject: string;
  university: string;
  course: string;
  targetScore: number | null;
  studyHours: number | null;
}

export interface UpdateStudentPayload {
  firstName: string;
  lastName: string;
  department: string;
  courses: string[];
  avatar: string;
}

/** Replaces all four answers; null clears one. */
export interface StudyProfilePayload {
  hardestSubject: string | null;
  universityOfChoice: string | null;
  courseOfChoice: string | null;
  studyHoursPerDay: number | null;
}
