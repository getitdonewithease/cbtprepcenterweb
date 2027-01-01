import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TestType, type TestRecord } from "../../types/testHistoryTypes";
import HistoryChart from "../HistoryChart";

const exam = (id: string, createdOn: string, mark: number): TestRecord => ({
  id,
  createdOn,
  type: TestType.Standard,
  status: "submitted",
  subjects: ["english", "mathematics", "physics", "chemistry"].map((name) => ({ name, percentage: mark, numberOfQuestions: 45 })),
  numberOfQuestions: 180,
  numberOfAttempted: 170,
  numberOfCorrect: 100,
  secondsUsed: 7000,
});

const TESTS = [exam("a", "2026-12-16T09:00:00Z", 50), exam("b", "2026-12-21T09:00:00Z", 65)];

describe("HistoryChart target", () => {
  it("draws the student's own target, not 250", () => {
    render(<HistoryChart tests={TESTS} target={300} />);
    expect(screen.getAllByText("300 / 400 pace")).toHaveLength(2);
    expect(screen.queryByText("250 / 400 pace")).toBeNull();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("the 300 pace is 40 marks above the latest");
  });

  it("says when the latest exam reaches the target", () => {
    render(<HistoryChart tests={TESTS} target={260} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("at or above the 260 pace");
  });

  it("draws no target until the profile is known", () => {
    render(<HistoryChart tests={TESTS} target={null} />);
    expect(screen.queryByText(/pace/)).toBeNull();
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("pace");
  });
});
