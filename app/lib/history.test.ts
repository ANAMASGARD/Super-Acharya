import { describe, expect, it } from "vitest";

import { groupBoardsByDay, type HistoryBoard } from "./history";

const board = (id: string, updatedAt: string): HistoryBoard => ({
  id: id.padEnd(21, "x"),
  title: id,
  updatedAt,
});

describe("groupBoardsByDay", () => {
  const now = new Date(2026, 10, 19, 15, 0, 0);

  it("groups newest first by local day and omits empty groups", () => {
    const groups = groupBoardsByDay(
      [
        board("old", new Date(2026, 10, 1, 9).toISOString()),
        board("today-early", new Date(2026, 10, 19, 8).toISOString()),
        board("yesterday", new Date(2026, 10, 18, 22).toISOString()),
        board("today-late", new Date(2026, 10, 19, 14).toISOString()),
      ],
      now,
    );
    expect(groups.map((g) => g.key)).toEqual(["today", "yesterday", "earlier"]);
    expect(groups[0]?.boards.map((b) => b.title)).toEqual([
      "today-late",
      "today-early",
    ]);
  });

  it("returns no groups for no drawings and files bad dates as earlier", () => {
    expect(groupBoardsByDay([], now)).toEqual([]);
    expect(
      groupBoardsByDay([board("bad", "not-a-date")], now).map((g) => g.key),
    ).toEqual(["earlier"]);
  });
});
