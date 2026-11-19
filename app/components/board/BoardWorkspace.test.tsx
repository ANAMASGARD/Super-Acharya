// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

import BoardWorkspace from "./BoardWorkspace";

const { callAction, navigate, query, params, t } = vi.hoisted(() => ({
  callAction: vi.fn(),
  navigate: vi.fn(),
  query: vi.fn(),
  params: { boardId: undefined as string | undefined },
  t: (key: string) => key,
}));
vi.mock("@agent-native/core/client/hooks", () => ({
  callAction,
  useActionQuery: query,
}));
vi.mock("@agent-native/core/client/i18n", () => ({ useT: () => t }));
vi.mock("react-router", () => ({
  useNavigate: () => navigate,
  useParams: () => params,
}));
vi.mock("./BoardEditor", () => ({
  default: ({ boardId }: { boardId: string }) => <div>{boardId}</div>,
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const boardId = "bbbbbbbbbbbbbbbbbbbbb";
const host = document.createElement("div");
let root = createRoot(host);

afterEach(async () => {
  await act(async () => root.unmount());
  root = createRoot(host);
  params.boardId = undefined;
  vi.resetAllMocks();
});

it("reads only the board and its library on a direct visit", async () => {
  params.boardId = boardId;
  query.mockReturnValue({ data: undefined });
  await act(async () => root.render(<BoardWorkspace />));
  expect(query).toHaveBeenCalledWith("get-board", { id: boardId });
  expect(query).toHaveBeenCalledWith("get-board-library", {});
  expect(query.mock.calls.map(([name]) => name)).not.toContain("list-boards");
  expect(host.textContent).toBe(boardId);
});

it("retries a failed first drawing creation with the same request ID", async () => {
  query.mockReturnValue({ data: { boards: [], latestBoardId: null } });
  callAction
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ id: boardId });
  await act(async () => root.render(<BoardWorkspace />));
  expect(host.textContent).toContain("Offline");
  await act(async () => host.querySelector("button")?.click());
  expect(callAction.mock.calls[1]).toEqual(callAction.mock.calls[0]);
  expect(navigate).toHaveBeenCalledWith(`/whiteboard/${boardId}`, {
    replace: true,
  });
});
