import { callAction, useActionQuery } from "@agent-native/core/client/hooks";
import { useT } from "@agent-native/core/client/i18n";
import { boardListSchema } from "@shared/whiteboard";
import { nanoid } from "nanoid";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { Button } from "@/components/ui/button";

import { BoardLoading } from "./BoardLoading";

const loadEditor = () => import("./BoardEditor");
const BoardEditor = lazy(loadEditor);

function BoardDetail({ boardId }: { boardId: string }) {
  const t = useT();
  const boardQuery = useActionQuery("get-board", { id: boardId });
  const libraryQuery = useActionQuery("get-board-library", {});
  return (
    <Suspense fallback={<BoardLoading label={t("whiteboard.loading")} />}>
      <BoardEditor
        boardId={boardId}
        boardQuery={boardQuery}
        libraryQuery={libraryQuery}
      />
    </Suspense>
  );
}

function OpenLatestBoard() {
  const t = useT();
  const navigate = useNavigate();
  const list = useActionQuery("list-boards", {});
  const [firstId] = useState(() => nanoid());
  const creating = useRef<Promise<{ id: string }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    // Fetch the editor while the action resolves the latest drawing. A failed
    // prefetch is reported through the router boundary when the editor mounts.
    void loadEditor().catch(() => {});
  }, []);
  useEffect(() => {
    if (!list.data) return;
    const { latestBoardId } = boardListSchema.parse(list.data);
    if (latestBoardId) {
      void navigate(`/whiteboard/${latestBoardId}`, { replace: true });
      return;
    }
    let active = true;
    creating.current ??= callAction("create-board", {
      requestId: firstId,
      title: t("whiteboard.untitled"),
    });
    void creating.current.then(
      (board) => {
        if (active) void navigate(`/whiteboard/${board.id}`, { replace: true });
      },
      (cause: unknown) => {
        if (active) {
          creating.current = null;
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not create drawing.",
          );
        }
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, firstId, list.data, navigate, t]);
  const message = error ?? list.error?.message;
  return (
    <div
      role="status"
      className="flex h-full flex-col items-center justify-center gap-4"
    >
      {message ?? t("whiteboard.opening")}
      {message && (
        <Button
          onClick={() => {
            setError(null);
            if (error) setAttempt((value) => value + 1);
            else void list.refetch();
          }}
        >
          {t("whiteboard.retry")}
        </Button>
      )}
    </div>
  );
}

export default function BoardWorkspace() {
  const { boardId } = useParams();
  if (!boardId) return <OpenLatestBoard />;
  return <BoardDetail key={boardId} boardId={boardId} />;
}
