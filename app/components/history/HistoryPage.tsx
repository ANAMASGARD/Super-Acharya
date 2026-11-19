import { useActionQuery } from "@agent-native/core/client/hooks";
import { useT } from "@agent-native/core/client/i18n";
import { boardListSchema } from "@shared/whiteboard";
import { IconChalkboard, IconHistory } from "@tabler/icons-react";
import { useMemo } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { APP_TITLE } from "@/lib/app-config";
import { BOARD_PATH } from "@/lib/chat-paths";
import { groupBoardsByDay, type HistoryBoard } from "@/lib/history";

const timeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatUpdated(updatedAt: string): string {
  const date = new Date(updatedAt);
  return Number.isNaN(date.getTime()) ? "" : timeFormat.format(date);
}

function HistoryRow({
  board,
  latest,
}: {
  board: HistoryBoard;
  latest: boolean;
}) {
  const t = useT();
  return (
    <li>
      <Link
        to={`${BOARD_PATH}/${encodeURIComponent(board.id)}`}
        className="group flex min-h-14 items-center gap-3 border-2 border-border bg-card px-4 py-3 shadow-md outline-none transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0"
      >
        <IconChalkboard className="size-5 shrink-0" strokeWidth={2} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-black">
            {board.title}
          </span>
          <span className="block text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {t("history.updated", { time: formatUpdated(board.updatedAt) })}
          </span>
        </span>
        {latest ? (
          <span className="shrink-0 border-2 border-border bg-primary px-2 py-0.5 text-xs font-black uppercase">
            {t("history.latest")}
          </span>
        ) : null}
        <span className="shrink-0 text-sm font-black uppercase underline decoration-2 underline-offset-4">
          {t("history.open")}
        </span>
      </Link>
    </li>
  );
}

export default function HistoryPage() {
  const t = useT();
  const query = useActionQuery("list-boards", {});
  const parsed = useMemo(
    () => (query.data ? boardListSchema.safeParse(query.data) : null),
    [query.data],
  );
  const list = parsed?.success ? parsed.data : null;
  const groups = useMemo(
    () => (list ? groupBoardsByDay(list.boards) : []),
    [list],
  );
  const failed = query.isError || (parsed !== null && !parsed.success);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 md:px-8">
      <header className="space-y-3 border-2 border-border bg-accent p-5 shadow-lg">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
          <IconHistory className="size-4" strokeWidth={2.5} aria-hidden />
          {APP_TITLE}
        </p>
        <h1 className="font-[family-name:var(--font-head)] text-3xl uppercase tracking-tight md:text-4xl">
          {t("history.title")}
        </h1>
        <p className="max-w-xl text-base font-medium">
          {t("history.subtitle")}
        </p>
      </header>

      {failed ? (
        <div
          role="alert"
          className="flex flex-col gap-3 border-2 border-border bg-destructive p-4 text-destructive-foreground shadow-md"
        >
          <p className="font-black">{t("history.error")}</p>
          <Button
            type="button"
            variant="secondary"
            className="self-start"
            onClick={() => void query.refetch()}
          >
            {t("history.retry")}
          </Button>
        </div>
      ) : !list ? (
        <div
          className="flex flex-col gap-3"
          aria-busy="true"
          aria-label={t("history.loading")}
        >
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-16 border-2 border-border" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-start gap-4 border-2 border-dashed border-border bg-card p-6">
          <p className="text-lg font-black">{t("history.empty")}</p>
          <Button asChild>
            <Link to={BOARD_PATH}>{t("history.start")}</Link>
          </Button>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.key} aria-labelledby={`history-${group.key}`}>
            <h2
              id={`history-${group.key}`}
              className="mb-3 inline-block border-2 border-border bg-secondary px-3 py-1 text-sm font-black uppercase tracking-widest text-secondary-foreground"
            >
              {t(`history.${group.key}`)}
            </h2>
            <ul className="flex flex-col gap-3">
              {group.boards.map((board) => (
                <HistoryRow
                  key={board.id}
                  board={board}
                  latest={board.id === list.latestBoardId}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
