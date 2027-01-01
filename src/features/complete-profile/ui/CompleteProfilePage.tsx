import { useId } from "react";
import type { ReactNode } from "react";
import { useWatch } from "react-hook-form";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/core/ui/cn";
import {
  AuthErrorBanner,
  AuthField,
  AuthLayout,
  PanelHeading,
  StepProgress,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/features/auth";
import { useUserContext } from "@/features/dashboard";
import {
  COMPULSORY_SUBJECT,
  NIGERIAN_UNIVERSITIES,
  POPULAR_COURSES,
  STUDY_HOURS,
  SubjectPicker,
  TARGET_MAX,
  TARGET_MIN,
  UTME_ELECTIVE_COUNT,
  subjectName,
  type SubjectChoice,
} from "@/features/exams";
import { useCompleteProfile } from "../hooks/useCompleteProfile";

/** After Google sign-up, in the same frame as email sign-up: subjects, then an optional goal. */

interface ChoiceChipsProps {
  legend: string;
  name: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
  isMarkedOptional?: boolean;
}

/** One optional answer; choosing it again clears it. */
const ChoiceChips = ({ legend, name, options, value, onChange, isMarkedOptional }: ChoiceChipsProps) => (
  <fieldset>
    <legend className="mb-3 text-sm font-semibold">
      {legend}
      {isMarkedOptional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
    </legend>
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label key={option.value} className="relative">
          <input
            type="checkbox"
            name={name}
            checked={value === option.value}
            onChange={() => onChange(value === option.value ? "" : option.value)}
            className="peer sr-only"
          />
          <span
            className={cn(
              "inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border bg-card px-3.5 text-sm font-medium transition-colors",
              "peer-checked:border-brand-orange peer-checked:bg-brand-orange/10 peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
            )}
          >
            {option.label}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

interface SelectFieldProps {
  label: string;
  placeholder: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

const SelectField = ({ label, placeholder, options, value, onChange }: SelectFieldProps) => {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "h-11 w-full appearance-none rounded-xl border border-input bg-card pl-3.5 pr-11 text-base shadow-soft transition-colors sm:text-sm",
            "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
            !value && "text-muted-foreground",
          )}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      </div>
    </div>
  );
};

const Message = ({ children }: { children: ReactNode }) => <div className="space-y-6">{children}</div>;

export const CompleteProfilePage = () => {
  const { refetchUser } = useUserContext();
  const { state, reload, form, step, isSaving, saveError, next, back } = useCompleteProfile(refetchUser);
  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = form;
  const values = useWatch({ control });
  const stream = values.stream ?? "";
  const electives = values.electives ?? [];
  const hasSubjects = electives.length === UTME_ELECTIVE_COUNT;

  if (state.status === "loading") {
    return (
      <AuthLayout>
        <p role="status" className="text-muted-foreground">
          Loading your account…
        </p>
      </AuthLayout>
    );
  }

  if (state.status === "error") {
    return (
      <AuthLayout>
        <Message>
          <PanelHeading title="We couldn't load your account" subtitle="Check your connection and try again." />
          <button type="button" onClick={() => void reload()} className={primaryButtonClass}>
            Try again
          </button>
        </Message>
      </AuthLayout>
    );
  }

  const changeSubjects = (choice: SubjectChoice) => {
    setValue("stream", choice.stream, { shouldValidate: Boolean(choice.stream) });
    setValue("electives", choice.electives, { shouldValidate: Boolean(errors.electives) });
    const hardest = values.hardestSubject ?? "";
    if (hardest && hardest !== COMPULSORY_SUBJECT && !choice.electives.includes(hardest)) setValue("hardestSubject", "");
  };

  return (
    <AuthLayout>
      <div className="space-y-7">
        <StepProgress step={step} label={step === 1 ? "Your subjects" : "Your target"} />

        <AuthErrorBanner message={saveError} />

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void next();
          }}
        >
          {step === 1 ? (
            <div className="space-y-6">
              <PanelHeading
                title={`Hi ${state.profile.firstName.trim() || "there"}, choose your subjects`}
                subtitle="Personalise your study experience so we can tailor practice tests, recommendations and analytics specifically for you."
              />
              <SubjectPicker
                stream={stream}
                electives={electives}
                onChange={changeSubjects}
                streamError={errors.stream?.message}
                electivesError={errors.electives?.message}
              />
              {hasSubjects ? (
                <ChoiceChips
                  legend="Which one do you find hardest?"
                  isMarkedOptional
                  name="hardestSubject"
                  options={[COMPULSORY_SUBJECT, ...electives].map((value) => ({ value, label: subjectName(value) }))}
                  value={values.hardestSubject ?? ""}
                  onChange={(value) => setValue("hardestSubject", value)}
                />
              ) : null}
            </div>
          ) : (
            <div className="space-y-6">
              <PanelHeading title="What are you aiming for?" subtitle="All of this is optional." />
              <SelectField
                label="University"
                placeholder="Choose a university"
                options={NIGERIAN_UNIVERSITIES}
                value={values.university ?? ""}
                onChange={(value) => setValue("university", value)}
              />
              <SelectField
                label="Course"
                placeholder="Choose a course"
                options={POPULAR_COURSES}
                value={values.course ?? ""}
                onChange={(value) => setValue("course", value)}
              />
              <AuthField
                label="Target score"
                type="number"
                inputMode="numeric"
                min={TARGET_MIN}
                max={TARGET_MAX}
                hint={`Out of 400, between ${TARGET_MIN} and ${TARGET_MAX}.`}
                error={errors.targetScore?.message}
                {...register("targetScore")}
              />
              <ChoiceChips
                legend="Study hours a day"
                name="studyHours"
                options={STUDY_HOURS.map((hours) => ({ value: hours, label: hours }))}
                value={values.studyHours ?? ""}
                onChange={(value) => setValue("studyHours", value)}
              />
            </div>
          )}

          {/* Actions: sticky on phones so they are always in reach */}
          <div className="sticky bottom-0 -mx-6 mt-8 flex items-center gap-3 border-t bg-background/95 px-6 py-4 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            {step === 2 ? (
              <button type="button" onClick={back} className={secondaryButtonClass} disabled={isSaving}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            ) : null}
            <button type="submit" className={cn(primaryButtonClass, "flex-1")} disabled={isSaving || (step === 1 && !hasSubjects)}>
              {isSaving ? (
                "Saving…"
              ) : step === 1 ? (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              ) : (
                "Finish"
              )}
            </button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
};

export default CompleteProfilePage;
