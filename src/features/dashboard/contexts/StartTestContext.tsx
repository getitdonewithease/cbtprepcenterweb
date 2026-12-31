import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { getAccessToken } from "@/core/auth/tokenStorage";
import { usePrepareTest } from "../hooks/usePrepareTest";
import type { PrepareTestPayload, TopicToPractise } from "../types/dashboardTypes";

export type SetupTab = "custom" | "standard";

type StartTestContextValue = ReturnType<typeof usePrepareTest> & {
  isSetupOpen: boolean;
  setSetupOpen: (open: boolean) => void;
  isProgressOpen: boolean;
  setProgressOpen: (open: boolean) => void;
  /**
   * Opens New Test on Custom, or the tab asked for; with a subject, only that subject is picked.
   * With a topic, opens "Practise <topic>" instead. A null opener keeps the last one for focus.
   */
  openSetup: (opener: HTMLElement | null, start?: { subject?: string; tab?: SetupTab; topic?: TopicToPractise }) => void;
  /** The subject the open setup was asked to start with, if any. */
  setupSubject: string | null;
  /** Set while the open setup is a topic's, and kept through its exit. */
  setupTopic: TopicToPractise | null;
  setupTab: SetupTab;
  startPreparing: (options: PrepareTestPayload) => Promise<void>;
  returnFocus: () => void;
};

const StartTestContext = createContext<StartTestContextValue | undefined>(undefined);

/**
 * Lives above the routes: every page mounts its own Layout, so a test that keeps
 * preparing "in the background" would otherwise be lost when the student changes page.
 */
export function StartTestProvider({ children }: { children: ReactNode }) {
  const prepare = usePrepareTest();
  const { handlePrepareTest, resetPrepareTest, dailyLimitMessage, clearDailyLimitMessage } = prepare;
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isProgressOpen, setProgressOpen] = useState(true);
  const [setupSubject, setSetupSubject] = useState<string | null>(null);
  const [setupTopic, setSetupTopic] = useState<TopicToPractise | null>(null);
  const [setupTab, setSetupTab] = useState<SetupTab>("custom");
  const openerRef = useRef<HTMLElement | null>(null);
  const { pathname } = useLocation();

  // The tab asked for lasts one opening: "Take a custom test instead" then reopens on Custom
  const setSetupOpen = useCallback((open: boolean) => {
    setIsSetupOpen(open);
    if (!open) setSetupTab("custom");
  }, []);

  useEffect(() => {
    setSetupOpen(false);
    // Signed out: never hand a prepared test to whoever signs in next
    if (!getAccessToken()) resetPrepareTest();
  }, [pathname, resetPrepareTest, setSetupOpen]);

  // The day's questions are used up: New Test comes back as they left it, with the message in it
  useEffect(() => {
    if (dailyLimitMessage) setSetupOpen(true);
  }, [dailyLimitMessage, setSetupOpen]);

  const openSetup: StartTestContextValue["openSetup"] = (opener, { subject, tab = "custom", topic } = {}) => {
    if (opener) openerRef.current = opener;
    clearDailyLimitMessage();
    setSetupSubject(subject ?? null);
    setSetupTopic(topic ?? null);
    setSetupTab(tab);
    setSetupOpen(true);
  };

  const startPreparing = (options: PrepareTestPayload) => {
    setProgressOpen(true);
    return handlePrepareTest(options);
  };

  const returnFocus = useCallback(() => {
    // One dialog can hand over to the next, which then owns focus
    if (document.querySelector('[role="dialog"][data-state="open"]')) return;

    const opener = openerRef.current;
    const canFocusOpener = opener?.isConnected && !opener.matches(":disabled");
    const target = canFocusOpener ? opener : document.getElementById("main-content");
    target?.focus();
  }, []);

  return (
    <StartTestContext.Provider
      value={{
        ...prepare,
        isSetupOpen,
        setSetupOpen,
        isProgressOpen,
        setProgressOpen,
        openSetup,
        setupSubject,
        setupTopic,
        setupTab,
        startPreparing,
        returnFocus,
      }}
    >
      {children}
    </StartTestContext.Provider>
  );
}

export function useStartTest() {
  const context = useContext(StartTestContext);
  if (context === undefined) {
    throw new Error("useStartTest must be used within a StartTestProvider");
  }
  return context;
}
