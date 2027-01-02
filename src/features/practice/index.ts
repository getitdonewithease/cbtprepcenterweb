// Export types
export * from './types/practiceTypes';
export * from './types/testScreenTypes';

// Export API functions
export * from './api/practiceApi';

// Export hooks
export * from './hooks/usePractice';

// Export UI components
export { default as TestInterface } from './ui/TestInterface';
export { default as TestReviewPage } from './ui/TestReviewPage';
export { default as ReviewView, type ReviewViewProps } from './ui/review/ReviewView';
// export { default as AIExplanationDialog } from './ui/AIExplanationDialog';
export { default as SubmissionRedirect } from './ui/SubmissionRedirect';
export { default as MathContent } from './ui/MathContent';
export { default as TestScreen, type TestScreenProps } from './ui/test-screen/TestScreen';
export { TestScreenLoading, TestScreenMessage } from './ui/test-screen/TestScreenMessage';
export { firstBlankIndex, groupBySubject } from './service/testScreenService';

// The question sheet and its parts, so Saved questions shows a question exactly as the review does
export { default as ReviewQuestionSheet } from './ui/review/ReviewQuestionSheet';
export { default as ReviewSolution } from './ui/review/ReviewSolution';
export { useSolutions, type Solutions } from './hooks/useSolutions';
export { solutionService, type OpenedSolution } from './service/solutionService';
export { default as TutorPinnedQuestion } from './ui/review/TutorPinnedQuestion';
export {
  OutcomeMark,
  Rich,
  letterOf,
  outcomeOf,
  primaryButton,
  quietButton,
  secondaryButton,
  subjectName,
  textLink,
  type Outcome,
} from './ui/review/reviewParts';
