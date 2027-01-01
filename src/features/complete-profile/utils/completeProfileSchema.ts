import { z } from "zod";
import { subjectsShape } from "@/features/auth";
import { targetError } from "@/features/exams";

/** Subjects are needed before any test can start; everything else is optional ("" = not answered). */
export const completeProfileSchema = z.object({
  ...subjectsShape,
  hardestSubject: z.string(),
  university: z.string(),
  course: z.string(),
  studyHours: z.string(),
  targetScore: z.string().superRefine((value, ctx) => {
    const message = value.trim() ? targetError(value) : null;
    if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
  }),
});
export type CompleteProfileValues = z.infer<typeof completeProfileSchema>;
