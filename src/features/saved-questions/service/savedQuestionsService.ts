import { outcomeOf } from "@/features/practice";
import { deleteQuestionNote, getSavedQuestions, removeSavedQuestion, saveQuestionNote } from "../api/savedQuestionsApi";
import type { SavedQuestion, SavedQuestionApiResponse } from "../types/savedQuestionsTypes";

/** The bank sends "null" and "" for missing text and pictures; the page wants undefined. */
const present = (value: string | null | undefined) => {
  const text = value?.trim();
  return text && !["null", "undefined"].includes(text.toLowerCase()) ? text : undefined;
};

export const toSavedQuestion = (item: SavedQuestionApiResponse): SavedQuestion => {
  // The bank sends the options in the shuffled order of the test they came from; show A to D
  const options = [...(item.optionCommandResponses ?? [])].sort((a, b) => (a.optionAlpha ?? "").localeCompare(b.optionAlpha ?? ""));
  const chosen = item.chosenOption ? options.findIndex((option) => option.optionAlpha === item.chosenOption) : -1;
  return {
    id: item.questionId,
    text: item.questionContent,
    options: options.map((option) => option.optionContent),
    optionAlphas: options.map((option) => option.optionAlpha),
    optionImages: options.map((option) => present(option.imageUrl) ?? ""),
    correctAnswer: Math.max(0, options.findIndex((option) => option.isCorrect)),
    userAnswer: chosen >= 0 ? chosen : undefined,
    isCorrect: item.isChosenOptionCorrect,
    subject: item.subjectName,
    examType: item.examType,
    examYear: item.examYear,
    section: present(item.section),
    imageUrl: present(item.imageUrl),
    solution: present(item.solution),
    // An opened "null" is no solution: don't offer it as a locked one
    hasSolution: item.hasSolution && !item.solution,
    isSaved: true,
    savedOn: item.savedOn,
    note: present(item.note),
  };
};

const newestFirst = (a: SavedQuestion, b: SavedQuestion) => (b.savedOn ?? "").localeCompare(a.savedOn ?? "");

export const savedQuestionsService = {
  /** Every saved question, newest first. */
  async load(): Promise<SavedQuestion[]> {
    const items: SavedQuestionApiResponse[] = await getSavedQuestions();
    return (items ?? []).map(toSavedQuestion).sort(newestFirst);
  },

  remove(questionId: string) {
    return removeSavedQuestion(questionId);
  },

  /** An empty note deletes the note. */
  async saveNote(questionId: string, note: string) {
    if (note) await saveQuestionNote(questionId, note);
    else await deleteQuestionNote(questionId);
  },
};

/** Wrong or skipped: still to fix. */
export const needsWork = (question: SavedQuestion) => outcomeOf(question) !== "right";

/** "UTME 2010", or nothing when the bank has no year. */
export const examLabel = (question: SavedQuestion) =>
  question.examType && question.examYear ? `${question.examType.toUpperCase()} ${question.examYear}` : "";

/** "30 Nov", the way the rest of the app writes a date. */
export const formatSavedOn = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/**
 * Notes written in the old editor use x^2, H_2 and plain line breaks. Outside maths ($...$)
 * turn those into what the question renderer understands, so old notes still read right.
 */
export const noteForDisplay = (note: string) =>
  note
    .split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part
            .replace(/\^(\d+)/g, "<sup>$1</sup>")
            .replace(/_(\d+)/g, "<sub>$1</sub>")
            .replace(/\n/g, "  \n"),
    )
    .join("");
