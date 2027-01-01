import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { completeProfileService, valuesOf } from "../service/completeProfileService";
import type { StudentProfile } from "../types/completeProfileTypes";
import { completeProfileSchema, type CompleteProfileValues } from "../utils/completeProfileSchema";

type ProfileState = { status: "loading" } | { status: "error" } | { status: "ready"; profile: StudentProfile };

const EMPTY: CompleteProfileValues = {
  stream: "",
  electives: [],
  hardestSubject: "",
  university: "",
  course: "",
  studyHours: "",
  targetScore: "",
};

/** Two steps after Google sign-up: subjects (saved on Continue), then the optional goal. */
export const useCompleteProfile = (onSaved: () => Promise<void>) => {
  const navigate = useNavigate();
  const [state, setState] = useState<ProfileState>({ status: "loading" });
  const [step, setStep] = useState<1 | 2>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const form = useForm<CompleteProfileValues>({ resolver: zodResolver(completeProfileSchema), defaultValues: EMPTY });
  const { reset, trigger, getValues } = form;

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const profile = await completeProfileService.getProfile();
      reset(valuesOf(profile));
      setState({ status: "ready", profile });
    } catch {
      setState({ status: "error" });
    }
  }, [reset]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (work: () => Promise<void>) => {
    setSaveError("");
    setIsSaving(true);
    try {
      await work();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "");
    } finally {
      setIsSaving(false);
    }
  };

  const next = async () => {
    if (state.status !== "ready" || isSaving) return;
    if (step === 1) {
      if (!(await trigger(["stream", "electives"]))) return;
      await save(async () => {
        await completeProfileService.saveSubjects(state.profile, getValues());
        setStep(2);
      });
      return;
    }
    if (!(await trigger())) return;
    await save(async () => {
      await completeProfileService.saveGoal(getValues());
      // The answers are saved; a failed refresh only means the dashboard loads them itself
      await onSaved().catch(() => undefined);
      navigate("/dashboard", { replace: true });
    });
  };

  const back = () => {
    setSaveError("");
    setStep(1);
  };

  return { state, reload: load, form, step, isSaving, saveError, next, back };
};
