# Classroom browser verification with Kane

The student opens an owned drawing, asks a math question, sees the teacher’s answer on the canvas and can stop a turn or reopen saved work. Codex will exercise these paths through the locally installed Kane CLI. The existing application, authentication and teacher remain the system under test.

## Approaches

We considered a standalone verification tool and an integration in this repository. The owner selected the existing repository so Codex, the app and its verification instructions travel together. The owner will handle event eligibility.

## Deliverables

- A pnpm entry point for running a selected classroom check in Kane agent mode against a configurable URL and an isolated, signed-in browser. Include checks for a known math answer, editing and reopening a drawing, and stopping a teaching turn before asking a follow-up.
- A machine-readable verdict based on Kane's terminal result and process exit status. Preserve evidence paths and distinguish browser setup or authentication failures from confirmed product defects. Codex reads the failure, makes a scoped correction and reruns the same check.
- A short contributor guide and project instruction explaining how to reproduce a run, find the evidence, and handle the synthetic account. Local recordings, raw evidence, provider keys and browser cookies stay outside the tracked source.
- Actual video of Kane driving the browser under Linux. Preserve the original capture for later editing and verify it decodes.
- Startup and editing improvements measured under the same local browser conditions before and after. Preserve session enforcement, save conflicts, board ownership and cancellation semantics.

## Verification

Use a disposable database and synthetic lesson. Use real configured teacher providers for the math path when available. Compare cold-cache canvas readiness and interaction times, run the focused unit checks, doctor, typecheck and production build, and confirm save/reopen against the persisted scene. Record the precise checks Kane completed and any external blockers. The builder selects the implementation details and uses existing application conventions.
