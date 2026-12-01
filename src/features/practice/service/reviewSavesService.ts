import { saveQuestion, unsaveQuestion } from "../api/practiceApi";

/** Saving and unsaving questions from a test review. */
export const reviewSavesService = {
  async save(sessionId: string, questionId: string) {
    await saveQuestion(sessionId, questionId);
  },
  async unsave(questionId: string) {
    await unsaveQuestion(questionId);
  },
};
