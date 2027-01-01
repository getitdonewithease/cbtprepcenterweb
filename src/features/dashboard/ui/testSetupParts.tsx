import { Slider } from "@/components/ui/slider";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING, OVERLAY_MOTION, PRESSABLE, PRIMARY_ACTION } from "@/core/ui/styles";
import { durationLabel, toDuration } from "../service/testSetupService";

/** Pieces shared by the windows that set up a test: New Test and Practise <topic>. */

export const SETUP_DIALOG_CLASS = cn(
  // Four subjects make New Test taller than a small phone, so it scrolls
  "fasiti-theme block max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto overflow-x-hidden rounded-2xl bg-card px-4 text-foreground sm:rounded-2xl sm:px-6",
  OVERLAY_MOTION,
);

export const SUBMIT_CLASS = cn(
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold",
  "disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
  PRESSABLE,
  PRIMARY_ACTION,
  FOCUS_RING,
);

export const COUNT_INPUT_CLASS = cn(
  "h-11 w-24 rounded-xl border-muted-foreground/60 text-base tabular-nums",
  "aria-[invalid=true]:border-destructive",
  FOCUS_RING,
);

interface DurationFieldProps {
  id: string;
  minutes: number;
  onChange: (minutes: number) => void;
}

export const DurationField = ({ id, minutes, onChange }: DurationFieldProps) => {
  const label = durationLabel(toDuration(minutes));
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p id={id} className="text-sm font-semibold">
          Duration
        </p>
        <p className="text-lg font-bold tabular-nums">{label}</p>
      </div>
      <Slider
        className="h-11"
        thumbProps={{ "aria-labelledby": id, "aria-valuetext": label }}
        min={5}
        max={120}
        step={1}
        value={[minutes]}
        onValueChange={(value) => onChange(value[0])}
      />
      <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>5 min</span>
        <span>2 hr</span>
      </div>
    </div>
  );
};
