import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PracticeTestType, type TopicToPractise } from "../../types/dashboardTypes";
import TopicTestDialog from "../TopicTestDialog";

const algebra: TopicToPractise = {
  topicId: "t1", topic: "Algebra", course: "mathematics", questionsAvailable: 32, passagesAvailable: null,
};
const reading: TopicToPractise = {
  topicId: "t2", topic: "Reading comprehension", course: "english", questionsAvailable: 21, passagesAvailable: 3,
};

const setup = (topic: TopicToPractise) => {
  const onStart = vi.fn();
  render(<TopicTestDialog topic={topic} open onOpenChange={() => undefined} onStart={onStart} isLoading={false} />);
  return { onStart, submit: screen.getByRole("button", { name: "Prepare Questions" }) };
};

describe("TopicTestDialog", () => {
  it("sends the topic, its subject, the number and a time that follows it", async () => {
    const { onStart, submit } = setup(algebra);
    const count = screen.getByRole("spinbutton", { name: /Questions/ });
    await userEvent.clear(count);
    expect(submit).toBeDisabled();
    await userEvent.type(count, "20");
    await userEvent.click(submit);
    expect(onStart).toHaveBeenCalledWith({
      duration: "00:20:00", courses: { mathematics: 20 }, practiceTestType: PracticeTestType.Custom, topicId: "t1",
    });
  });

  it("won't ask for more questions than the topic has", async () => {
    const { submit } = setup(algebra);
    const count = screen.getByRole("spinbutton", { name: /Questions/ });
    await userEvent.clear(count);
    await userEvent.type(count, "33");
    expect(submit).toBeDisabled();
    expect(count).toHaveAccessibleDescription("Use 5 to 32 questions.");
  });

  it("asks for whole passages on a passage topic, up to the ones there are", async () => {
    const { onStart, submit } = setup(reading);
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    await userEvent.click(screen.getByRole("radio", { name: "2" }));
    await userEvent.click(submit);
    expect(onStart).toHaveBeenCalledWith({
      duration: "00:20:00", courses: { english: 2 }, practiceTestType: PracticeTestType.Custom, topicId: "t2",
    });
  });
});
