import { getSavedQuestionIds, saveQuestion, unsaveQuestion } from "../api/practiceApi";

/** Saving and unsaving questions from a test review. */
export const reviewSavesService = {
  async loadSavedIds(): Promise<Set<string>> {
    return new Set(await getSavedQuestionIds());
  },
  async save(sessionId: string, questionId: string) {
    await saveQuestion(sessionId, questionId);
  },
  async unsave(questionId: string) {
    await unsaveQuestion(questionId);
  },
};
