import { ClientOnly } from "@agent-native/toolkit/app/shared/ClientOnly";

import { BoardLoading } from "./BoardLoading";
import BoardWorkspace from "./BoardWorkspace";

export default function BoardPage() {
  return (
    <div className="h-dvh w-full overflow-hidden">
      <ClientOnly fallback={<BoardLoading />}>
        <BoardWorkspace />
      </ClientOnly>
    </div>
  );
}
