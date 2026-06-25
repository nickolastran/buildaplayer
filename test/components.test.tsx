import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModeToggle } from "@/components/ModeToggle";
import { SpinRow } from "@/components/SpinRow";
import { BuildProgress } from "@/components/BuildProgress";
import {
  HITTER_ATTRIBUTES,
  buildFromSlots,
  createSlots,
  mulberry32,
  scaleTo99,
} from "@/lib/engine";
import { makePlayer } from "./fixtures";

const pool = [
  makePlayer("a", "hitter", { contact: 80 }),
  makePlayer("b", "hitter", { contact: 70 }),
  makePlayer("c", "hitter", { contact: 60 }),
  makePlayer("d", "hitter", { contact: 50 }),
  makePlayer("e", "hitter", { contact: 40 }),
  makePlayer("f", "hitter", { contact: 30 }),
];
const slots = createSlots(pool, "hitter", 5, 1, mulberry32);
const contactMeta = HITTER_ATTRIBUTES[0]!;

describe("ModeToggle", () => {
  it("exposes an accessible radiogroup and moves with arrow keys", async () => {
    const onChange = vi.fn();
    render(<ModeToggle mode="hitter" onChange={onChange} />);
    expect(
      screen.getByRole("radiogroup", { name: /player type/i }),
    ).toBeInTheDocument();
    screen.getByRole("radio", { name: "Hitter" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("pitcher");
  });
});

describe("SpinRow", () => {
  it("renders five candidates as a radiogroup with 0–99 ratings", () => {
    render(
      <SpinRow
        meta={contactMeta}
        slot={slots.contact!}
        season={2025}
        onChoose={() => {}}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: /choose the contact player/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    // the season label appears under each card
    expect(screen.getAllByText("2025").length).toBe(5);
  });

  it("calls onChoose with the clicked player's id", async () => {
    const onChoose = vi.fn();
    render(
      <SpinRow
        meta={contactMeta}
        slot={slots.contact!}
        season={2025}
        onChoose={onChoose}
      />,
    );
    const first = slots.contact!.candidates[0]!;
    await userEvent.click(
      screen.getByRole("radio", { name: new RegExp(first.name, "i") }),
    );
    expect(onChoose).toHaveBeenCalledWith(first.id);
  });

  it("shows the 0–99 rating, not the raw 20–80 grade", () => {
    const slot = slots.contact!;
    render(
      <SpinRow meta={contactMeta} slot={slot} season={2025} onChoose={() => {}} />,
    );
    const top = slot.candidates[0]!;
    expect(
      screen.getByText(String(scaleTo99(top.grades.contact!))),
    ).toBeInTheDocument();
  });
});

describe("BuildProgress (OVERALL gating)", () => {
  it("shows slots-left and a pending OVERALL before completion", () => {
    const build = buildFromSlots(slots, "hitter"); // nothing chosen
    render(
      <BuildProgress
        metas={HITTER_ATTRIBUTES}
        build={build}
        currentKey="contact"
        onJump={() => {}}
      />,
    );
    expect(screen.getByText(/6 slots left/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/overall pending, 6 slots left/i),
    ).toBeInTheDocument();
  });

  it("reveals the OVERALL rating once complete", () => {
    const chosen = Object.fromEntries(
      Object.entries(slots).map(([k, s]) => [
        k,
        { ...s, chosenId: s.candidates[0]!.id },
      ]),
    );
    const build = buildFromSlots(chosen, "hitter");
    render(
      <BuildProgress
        metas={HITTER_ATTRIBUTES}
        build={build}
        currentKey="contact"
        onJump={() => {}}
      />,
    );
    expect(
      screen.getByLabelText(new RegExp(`overall rating ${build.rating}`, "i")),
    ).toBeInTheDocument();
  });
});
