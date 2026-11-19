import type { z } from "zod";

import type { boardSummarySchema } from "@shared/whiteboard";

export type HistoryBoard = z.infer<typeof boardSummarySchema>;
export type HistoryGroupKey = "today" | "yesterday" | "earlier";
export interface HistoryGroup {
  key: HistoryGroupKey;
  boards: HistoryBoard[];
}

const startOfLocalDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

function groupKey(updatedAt: string, now: Date): HistoryGroupKey {
  const time = new Date(updatedAt).getTime();
  if (Number.isNaN(time)) return "earlier";
  const dayStart = startOfLocalDay(now);
  if (time >= dayStart) return "today";
  if (time >= dayStart - 24 * 60 * 60 * 1000) return "yesterday";
  return "earlier";
}

/** Newest first, grouped by local calendar day. Empty groups are omitted. */
export function groupBoardsByDay(
  boards: readonly HistoryBoard[],
  now: Date = new Date(),
): HistoryGroup[] {
  const sorted = [...boards].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
  const groups = new Map<HistoryGroupKey, HistoryBoard[]>();
  for (const board of sorted) {
    const key = groupKey(board.updatedAt, now);
    groups.set(key, [...(groups.get(key) ?? []), board]);
  }
  return (["today", "yesterday", "earlier"] as const).flatMap((key) => {
    const items = groups.get(key);
    return items ? [{ key, boards: items }] : [];
  });
}
