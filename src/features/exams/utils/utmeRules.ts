/** UTME: Use of English plus three more subjects. */
export const UTME_ELECTIVE_COUNT = 3;

/** The target scores the API accepts, out of 400. */
export const TARGET_MIN = 100;
export const TARGET_MAX = 400;

export const targetError = (value: string) => {
  const n = Number(value);
  if (!value.trim() || !Number.isInteger(n)) return "Enter a whole number.";
  if (n < TARGET_MIN || n > TARGET_MAX) return `Choose a target between ${TARGET_MIN} and ${TARGET_MAX}.`;
  return null;
};
