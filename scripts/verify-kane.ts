import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  open,
  readFile,
  realpath,
  writeFile,
} from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

import { z } from "zod";

const newDrawing =
  'Wait for the signed-in whiteboard canvas. Open its top-left "Open menu", choose "New drawing", and work on that fresh drawing.';
const askTeacher =
  'To type a question, click "Choose teacher voice", then "Type a question instead". Enter the prompt in "Your question" and submit using the "Ask Acharya" button.';
const caseNames = z.enum(["classroom", "math", "persistence", "interruption"]);
type Check = z.infer<typeof caseNames>;

function objective(check: Check, tag: string) {
  switch (check) {
    case "classroom":
      return [
        "Open the signed-in classroom and verify the Excalidraw drawing canvas and its toolbar actually appear.",
        'Click "Choose teacher voice", then "Type a question instead". In "Your question", type "What is seven plus five?" and verify the textarea retains that text and the "Ask Acharya" submit button is enabled. Leave the question unsent.',
        "Verify the classroom stays usable and no AgentKitProvider error, React error boundary or application crash appears during these actions. A page stuck loading or redirected to sign-in is a failed check.",
      ].join(" ");
    case "math":
      return [
        newDrawing,
        askTeacher,
        'Ask "Solve x² − 5x + 6 = 0 by factoring. Write the factorization and both roots on the board."',
        "Wait for the actual teaching steps and visually verify the canvas shows the factorization (x − 2)(x − 3) or its equivalent and BOTH roots x = 2 and x = 3. The question or a spoken/transcript-only answer is insufficient.",
      ].join(" ");
    case "persistence":
      return [
        newDrawing,
        `Open the menu, select "Rename drawing", replace the name with "${tag}", and click "Save".`,
        `Use the Excalidraw Text tool (T), click the middle of the canvas, type "${tag}", and finish editing with Escape.`,
        'Choose "Save now" from the menu. Wait for "Saved". Record the current drawing URL, then actually reload the page.',
        `Verify the same drawing URL and that "${tag}" is still visible as text on the canvas. Open "Open drawings" from the menu and verify the named drawing is marked Current.`,
      ].join(" ");
    case "interruption":
      return [
        newDrawing,
        askTeacher,
        'Wait for the automatic greeting to finish. Ask "Teach the 17 times table from 1 through 15, one row at a time, and explain each multiplication on the board."',
        'Immediately after submitting the multiplication question, click the active lesson’s "Stop" button while it is running. Verify Stop disappears and the question control is available again.',
        "Read the canvas immediately after Stop. Save the COUNT of equations from the 17 times table as rows_at_stop. Use the number 0 if the teacher stopped before writing any. Keep the viewport unchanged.",
        'Use the same typed-question control to ask "What is 8 + 5? Write the answer on the board."',
        "Wait for the addition lesson to finish. Visually verify the canvas shows the addition result 13. Count only equations from the 17 times table again as rows_after_answer. Assert that the two numeric counts are equal. Include both counts in the result together with the addition answer.",
      ].join(" ");
  }
}

const eventSchema = z.object({
  type: z.string().optional(),
  step: z.number().optional(),
  remark: z.string().optional(),
  status: z.string().optional(),
  summary: z.string().optional(),
  message: z.string().optional(),
  reason: z.string().optional(),
  result_code: z.union([z.string(), z.number()]).optional(),
  verdict: z.object({ confirmed: z.boolean().optional() }).nullish(),
  session_dir: z.string().optional(),
  test_url: z.string().optional(),
});

function showProgress(line: string) {
  let event: z.infer<typeof eventSchema>;
  try {
    event = eventSchema.parse(JSON.parse(line));
  } catch {
    // The final verdict rejects malformed event streams. Keep recording the raw bytes.
    return;
  }
  const compact = (s: string) =>
    stripVTControlCharacters(s).replace(/\s+/g, " ").slice(0, 300);
  if (!event.type && event.step !== undefined && event.status) {
    console.error(
      `[Kane] Step ${event.step} ${compact(event.status)}  ${compact(event.remark ?? "")}`.trimEnd(),
    );
  } else if (event.type === "run_end" || event.type === "error") {
    console.error(
      `[Kane] ${compact(event.status ?? event.type)}  ${compact(event.summary ?? event.message ?? event.reason ?? "")}`.trimEnd(),
    );
  }
}

export function kaneVerdict(stdout: string, exitCode: number | null) {
  const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
  let last: z.infer<typeof eventSchema> | undefined;
  let failedStep = false;
  let terminalCount = 0;
  try {
    for (const line of lines) {
      last = eventSchema.parse(JSON.parse(line));
      if (last.type === "run_end") terminalCount++;
      if (!last.type && last.status === "failed") failedStep = true;
    }
  } catch {
    return { status: "incomplete", reason: "Invalid Kane event stream." };
  }
  if (exitCode === 2)
    return {
      status: "setup_error",
      reason:
        last?.message ?? last?.reason ?? "Kane could not start the check.",
    };
  // Some Kane versions propagate the shell status for SIGINT or SIGTERM.
  if (exitCode === null || [3, 130, 143].includes(exitCode))
    return {
      status: "interrupted",
      reason: "Kane timed out or was interrupted.",
    };
  if (last?.type !== "run_end" || terminalCount !== 1) {
    return {
      status: "incomplete",
      reason: last?.message ?? "Missing or ambiguous final Kane verdict.",
    };
  }
  const bug =
    String(last.result_code) === "740" && last.verdict?.confirmed === true;
  const passed =
    exitCode === 0 && last.status === "passed" && !failedStep && !bug;
  return {
    status: passed ? "passed" : bug ? "confirmed_bug" : "failed",
    reason: last.summary || last.reason,
    sessionDir: last.session_dir,
    testUrl: last.test_url,
  };
}

async function main() {
  const check = caseNames.safeParse(process.argv[2]);
  if (!check.success || process.argv.length !== 3) {
    throw new Error(
      "Usage: pnpm run verify:kane <classroom|math|persistence|interruption>",
    );
  }
  const url = z
    .url({ protocol: /^https?$/ })
    // guard:allow-env-credential — target classroom URL configured by the local CLI operator
    .parse(process.env.KANE_URL || "http://localhost:8080/whiteboard");
  // guard:allow-env-credential — debugging endpoint for the operator's isolated Chrome window
  const cdp = process.env.KANE_CDP_ENDPOINT;
  const requestedDir =
    // guard:allow-env-credential — local evidence output directory for this CLI run
    process.env.KANE_EVIDENCE_DIR ||
    path.join(
      // guard:allow-env-credential — XDG base path for this developer machine's local run files
      process.env.XDG_STATE_HOME || path.join(homedir(), ".local/state"),
      "super-acharya/kane",
    );
  const root = fileURLToPath(new URL("../", import.meta.url));
  // realpath also resolves an evidence directory reached through a symlink.
  await mkdir(requestedDir, { recursive: true, mode: 0o700 });
  const parent = await realpath(requestedDir);
  const relative = path.relative(await realpath(root), parent);
  if (relative !== ".." && !relative.startsWith(".." + path.sep)) {
    throw new Error(
      "Choose KANE_EVIDENCE_DIR outside this repository for private browser evidence.",
    );
  }
  const dir = await mkdtemp(path.join(parent, check.data + "-"));
  const stdoutPath = path.join(dir, "events.ndjson");
  const errorPath = path.join(dir, "kane.stderr.log");
  const stdout = await open(stdoutPath, "wx", 0o600);
  const stderr = await open(errorPath, "wx", 0o600);
  const args = [
    "run",
    objective(check.data, "Kane " + randomUUID().slice(0, 8)),
    "--target",
    "desktop",
    "--agent",
    "--url",
    url,
    "--bug-detection",
    "stop",
    "--assertion-failure-mode",
    "stop",
    "--final-validation",
    "on",
    "--timeout",
    "600",
  ];
  if (cdp) args.push("--cdp-endpoint", cdp);
  // guard:allow-env-credential — boolean display-mode switch for local Chrome
  else if (process.env.KANE_HEADLESS === "1") args.push("--headless");
  console.error("Kane evidence directory:", dir);
  let exitCode: number | null = 2;
  let startError: string | undefined;
  try {
    const child = spawn("kane-cli", args, {
      cwd: dir,
      env: { ...process.env, KANE_CLI_USER_AGENT: "codex" },
      stdio: ["ignore", "pipe", stderr.fd],
    });
    const output = child.stdout;
    if (!output) throw new Error("Kane did not provide its agent output stream.");
    const progress = createInterface({
      input: output,
      crlfDelay: Infinity,
    });
    progress.on("line", showProgress);
    const interrupt = () => child.kill("SIGINT");
    const terminate = () => child.kill("SIGTERM");
    process.once("SIGINT", interrupt);
    process.once("SIGTERM", terminate);
    const finished = new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    [exitCode] = await Promise.all([
      finished,
      pipeline(output, stdout.createWriteStream()),
    ]).finally(() => {
      progress.close();
      process.off("SIGINT", interrupt);
      process.off("SIGTERM", terminate);
    });
  } catch (cause) {
    startError =
      cause instanceof Error ? cause.message : "Could not start Kane CLI.";
  } finally {
    await Promise.all([stdout.close(), stderr.close()]);
  }
  const [events, diagnostics] = await Promise.all([
    readFile(stdoutPath, "utf8"),
    readFile(errorPath, "utf8"),
  ]);
  const verdict = kaneVerdict(events, exitCode);
  const evidencePath = /evidence serve ([^\r\n]+?\.evidence)`/m.exec(
    diagnostics,
  )?.[1];
  const report = {
    check: check.data,
    exitCode,
    ...verdict,
    ...(startError && { reason: startError }),
    stdoutPath,
    errorPath,
    evidencePath,
  };
  const json = JSON.stringify(report, null, 2) + "\n";
  await writeFile(path.join(dir, "verdict.json"), json, { mode: 0o600 });
  process.stdout.write(json);
  if (verdict.status !== "passed") process.exitCode = exitCode || 1;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error: unknown) => {
    console.error(
      error instanceof Error ? error.message : "Kane verification failed.",
    );
    process.exitCode = 2;
  });
}
