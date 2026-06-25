import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModeToggle } from "@/components/ModeToggle";
import { CandidateColumn } from "@/components/CandidateColumn";
import { AdvancedStats } from "@/components/AdvancedStats";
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
  it("is an accessible radiogroup that moves with arrow keys", async () => {
    const onChange = vi.fn();
    render(<ModeToggle mode="hitter" onChange={onChange} />);
    screen.getByRole("radio", { name: "Hitter" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("pitcher");
  });
});

describe("CandidateColumn (vertical select)", () => {
  it("renders five candidates as a radiogroup showing 0–99 ratings", () => {
    render(
      <CandidateColumn
        meta={contactMeta}
        slot={slots.contact!}
        season={2025}
        pendingId={null}
        previewId={null}
        onPreview={() => {}}
        onSelect={() => {}}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: /choose the contact player/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    const top = slots.contact!.candidates[0]!;
    expect(
      screen.getByText(String(scaleTo99(top.grades.contact!))),
    ).toBeInTheDocument();
  });

  it("selects (not confirms) on click and previews on hover", async () => {
    const onSelect = vi.fn();
    const onPreview = vi.fn();
    render(
      <CandidateColumn
        meta={contactMeta}
        slot={slots.contact!}
        season={2025}
        pendingId={null}
        previewId={null}
        onPreview={onPreview}
        onSelect={onSelect}
      />,
    );
    const first = slots.contact!.candidates[0]!;
    const card = screen.getByRole("radio", { name: new RegExp(first.name, "i") });
    await userEvent.hover(card);
    expect(onPreview).toHaveBeenCalledWith(first.id);
    await userEvent.click(card);
    expect(onSelect).toHaveBeenCalledWith(first.id);
  });
});

describe("AdvancedStats", () => {
  it("renders the stat grid scaffold (with em dashes) even when empty", () => {
    render(<AdvancedStats player={undefined} mode="hitter" />);
    // labels are always present so the panel never resizes on hover
    expect(screen.getByText("xwOBA")).toBeInTheDocument();
    expect(screen.getByText("BB%")).toBeInTheDocument();
    // values render as em dashes when no player is focused
    expect(screen.getAllByText("—").length).toBeGreaterThan(1);
  });

  it("renders the focused player's advanced metrics", () => {
    const player = makePlayer("a", "hitter", { contact: 80 }); // xwoba 0.34, bbRate 8.5
    render(<AdvancedStats player={player} mode="hitter" />);
    expect(screen.getByText("xwOBA")).toBeInTheDocument();
    expect(screen.getByText(".340")).toBeInTheDocument();
    expect(screen.getByText("8.5%")).toBeInTheDocument();
  });
});

describe("BuildProgress (OVERALL gating)", () => {
  it("shows slots-left and a pending OVERALL before completion", () => {
    const build = buildFromSlots(slots, "hitter");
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
