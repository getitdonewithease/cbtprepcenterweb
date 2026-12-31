import { Check } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { COMPULSORY_SUBJECT, DEPARTMENTS, departmentSubjects, getSubjectLabel } from "../data/subjectCatalog";
import { UTME_ELECTIVE_COUNT } from "../utils/utmeRules";

/** Stream, then three subjects beside Use of English. Shared by email and Google sign-up. */

export interface SubjectChoice {
  stream: string;
  electives: string[];
}

interface SubjectPickerProps extends SubjectChoice {
  onChange: (next: SubjectChoice) => void;
  streamError?: string;
  electivesError?: string;
}

export const subjectName = (value: string) => (value === COMPULSORY_SUBJECT ? "Use of English" : getSubjectLabel(value));

export const SubjectPicker = ({ stream, electives, onChange, streamError, electivesError }: SubjectPickerProps) => {
  const streamSubjects = (departmentSubjects[stream] ?? []).filter((s) => s !== COMPULSORY_SUBJECT);
  const remaining = UTME_ELECTIVE_COUNT - electives.length;

  // Keep only picks that exist in the new stream
  const chooseStream = (value: string) =>
    onChange({ stream: value, electives: electives.filter((s) => departmentSubjects[value]?.includes(s)) });

  const toggleElective = (value: string) => {
    if (electives.includes(value)) onChange({ stream, electives: electives.filter((s) => s !== value) });
    else if (remaining > 0) onChange({ stream, electives: [...electives, value] });
  };

  return (
    <div className="space-y-6">
      {/* Stream */}
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Your stream</legend>
        <div className="grid grid-cols-3 gap-2">
          {DEPARTMENTS.map(({ value, label }) => (
            <label key={value} className="relative">
              <input
                type="radio"
                name="stream"
                value={value}
                checked={stream === value}
                onChange={() => chooseStream(value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-xl border bg-card px-2 text-center text-sm font-semibold shadow-soft transition-colors",
                  "peer-checked:border-brand-orange peer-checked:bg-brand-orange/10 peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                )}
              >
                {label.replace(" / Humanities", "")}
              </span>
            </label>
          ))}
        </div>
        {streamError ? <p className="mt-2 text-sm text-destructive">{streamError}</p> : null}
      </fieldset>

      {/* Subjects */}
      {stream ? (
        <fieldset>
          <legend className="mb-3 flex w-full items-center justify-between text-sm font-semibold">
            <span>Your subjects</span>
            <span className="font-normal text-muted-foreground" aria-live="polite">
              {remaining > 0 ? `Choose ${remaining} more` : "All set"}
            </span>
          </legend>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-brand-orange bg-brand-orange/10 px-3.5 text-sm font-semibold">
              <Check className="h-4 w-4 text-brand-text" aria-hidden="true" />
              Use of English
              <span className="font-normal text-muted-foreground">· compulsory</span>
            </span>
            {streamSubjects.map((value) => {
              const isChosen = electives.includes(value);
              const isLocked = !isChosen && remaining === 0;
              return (
                <label key={value} className="relative">
                  <input
                    type="checkbox"
                    checked={isChosen}
                    disabled={isLocked}
                    onChange={() => toggleElective(value)}
                    aria-label={subjectName(value)}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border bg-card px-3.5 text-sm font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                      isChosen && "border-brand-orange bg-brand-orange/10 font-semibold",
                      isLocked && "cursor-not-allowed border-dashed bg-transparent text-muted-foreground",
                    )}
                  >
                    {isChosen ? <Check className="h-4 w-4 text-brand-text" aria-hidden="true" /> : null}
                    {subjectName(value)}
                  </span>
                </label>
              );
            })}
          </div>
          {electivesError ? (
            <p className="mt-2 text-sm text-destructive">{electivesError}</p>
          ) : null}
        </fieldset>
      ) : (
        <p className="text-sm text-muted-foreground">Choose your stream to see its subjects.</p>
      )}
    </div>
  );
};
