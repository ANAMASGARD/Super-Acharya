# Classroom verification and responsiveness implementation plan

Implement the [approved design](../specs/2026-11-16-kane-verification-design.md) on main with focused subagent work. Use the existing React Router, Excalidraw, Agent-Native action queries and pnpm. Keep recordings and raw test evidence outside Git.

## Tasks

- [x] Split optional workspace chrome out of the whiteboard and public startup path in app/root.tsx. Fetch the board through shared actions alongside loading the editor. Fetch the drawing list when the picker needs it. Verify session gating, new and existing board routing, picker recovery and the production build.
- [x] Reduce synchronous scene processing on editor changes in BoardEditor.tsx and the save queue. Preserve immediate dirty detection, explicit flush, conflict recovery, validation, title changes and edits arriving during an outstanding save. Test immediate flush and later edits.
- [x] Add a pnpm Kane verification command and contributor instructions. Exercise the math, persistence and interruption objectives through the real CLI. Fail on a missing terminal verdict, failed assertion or unsuccessful exit. Retain a local transcript and report evidence.
- [x] Record a signed-in, isolated Chrome session under Linux while Kane drives it. Inspect each completed run and its actual persisted scene where relevant. Verify the recording with ffprobe and decode it. Compare cold-cache startup under the same throttling as the baseline. Run typecheck, focused tests, doctor and build, and update memory/memory.md.
