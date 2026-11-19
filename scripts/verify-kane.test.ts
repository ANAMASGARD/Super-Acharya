import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { kaneVerdict } from "./verify-kane";

const pass =
  '{"type":"run_end","status":"passed","summary":"The drawing reopened."}';
const failed =
  '{"type":"run_end","status":"failed","summary":"Redirected to sign-in."}';

describe("Kane browser verdict", () => {
  it("requires a completed passing check and successful process exit", () => {
    expect(
      kaneVerdict('{"step":2,"status":"done"}\n' + pass + "\n", 0).status,
    ).toBe("passed");
    expect(kaneVerdict(pass, 1).status).toBe("failed");
    expect(kaneVerdict(failed, 0).status).toBe("failed");
  });

  it("rejects contradictory, truncated and malformed evidence", () => {
    expect(kaneVerdict('{"step":2,"status":"failed"}\n' + pass, 0).status).toBe(
      "failed",
    );
    for (const text of [
      "",
      '{"step":1,"status":"done"}',
      pass + "\n" + pass,
      pass + "\n{",
    ]) {
      expect(kaneVerdict(text, 0).status).toBe("incomplete");
    }
  });

  it("keeps setup errors, interruptions, and confirmed bugs distinct", () => {
    expect(
      kaneVerdict('{"type":"error","message":"Login required"}', 2),
    ).toEqual({ status: "setup_error", reason: "Login required" });
    expect(kaneVerdict("", 3).status).toBe("interrupted");
    expect(kaneVerdict('{"type":"stream_start"}', 130).status).toBe("interrupted");
    expect(kaneVerdict("", 143).status).toBe("interrupted");
    expect(kaneVerdict("", null).status).toBe("interrupted");
    expect(kaneVerdict(failed, 1)).toMatchObject({
      status: "failed",
      reason: "Redirected to sign-in.",
    });
    expect(
      kaneVerdict(
        '{"type":"run_end","status":"failed","result_code":740,"verdict":{"confirmed":true}}',
        1,
      ).status,
    ).toBe("confirmed_bug");
  });
});

it("preserves raw CLI evidence and exits unsuccessfully on an incomplete run", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "kane-runner-test-"));
  const events =
    '{"type":"stream_start"}\r\n{"step":2,"status":"done","remark":"Opened the classroom"}\r\n';
  const hint =
    "evidence: view locally with `kane-cli evidence serve /fixture/run.evidence`\n";
  try {
    const bin = path.join(dir, "bin");
    await mkdir(bin);
    await writeFile(
      path.join(bin, "kane-cli"),
      [
        "#!/usr/bin/env node",
        'require("node:fs").writeFileSync("args.json", JSON.stringify(process.argv.slice(2)));',
        "process.stdout.write(" + JSON.stringify(events) + ");",
        "process.stderr.write(" + JSON.stringify(hint) + ");",
      ].join("\n"),
      { mode: 0o700 },
    );
    const run = spawnSync(
      process.execPath,
      ["--import", "tsx", "scripts/verify-kane.ts", "persistence"],
      {
        env: {
          ...process.env,
          // guard:allow-env-credential — prepend the temporary test binary to the executable search path
          PATH: bin + path.delimiter + process.env.PATH,
          KANE_URL: "http://localhost:5392/whiteboard",
          KANE_CDP_ENDPOINT: "http://127.0.0.1:19382",
          KANE_EVIDENCE_DIR: dir,
        },
        encoding: "utf8",
      },
    );
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("[Kane] Step 2 done  Opened the classroom");
    const report = JSON.parse(run.stdout);
    expect(report).toMatchObject({
      check: "persistence",
      status: "incomplete",
      exitCode: 0,
      evidencePath: "/fixture/run.evidence",
    });
    expect(await readFile(report.stdoutPath, "utf8")).toBe(events);
    expect(await readFile(report.errorPath, "utf8")).toBe(hint);
    expect(
      JSON.parse(
        await readFile(
          path.join(path.dirname(report.stdoutPath), "verdict.json"),
          "utf8",
        ),
      ),
    ).toEqual(report);
    const args = JSON.parse(
      await readFile(
        path.join(path.dirname(report.stdoutPath), "args.json"),
        "utf8",
      ),
    );
    expect(args).toEqual(
      expect.arrayContaining([
        "--agent",
        "--cdp-endpoint",
        "http://127.0.0.1:19382",
        "--url",
        "http://localhost:5392/whiteboard",
      ]),
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
