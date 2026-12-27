import type { ReviewQuestion } from "@/features/practice";

// What the saved questions endpoint returns
export interface SavedQuestionOption {
  optionContent: string;
  optionAlpha: string;
  isCorrect: boolean;
  imageUrl: string | null;
}

export interface SavedQuestionApiResponse {
  questionId: string;
  subjectName: string;
  questionContent: string;
  examType: string;
  examYear: string;
  section: string | null;
  /** null until the student opens it. */
  solution: string | null;
  /** Absent from older API versions, which always send the text. */
  hasSolution?: boolean;
  imageUrl: string | null;
  chosenOption: string | null;
  isChosenOptionCorrect: boolean;
  savedOn: string;
  note: string | null;
  optionCommandResponses: SavedQuestionOption[];
}

/**
 * A saved question as the page uses it: the review's own question shape, so the review's
 * question sheet, solution and tutor show it exactly as they show a test question.
 */
export interface SavedQuestion extends ReviewQuestion {
  correctAnswer: number;
  /** ISO date the question was saved. */
  savedOn: string;
  note?: string;
}

export type SavedQuestionsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; questions: SavedQuestion[] };
