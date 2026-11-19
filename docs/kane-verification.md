# Verify the classroom with Kane and Codex

Run a check against a disposable classroom and a dedicated browser signed in as a synthetic student. The classroom check uses the current drawing. The other checks each create a fresh drawing. The math and interruption checks call the configured teacher services. Kane uses TestMu AI credits and can store run details and screenshots in the active Test Manager project.

## Connect Kane

With Node, pnpm and Chrome installed, set up the developer tools once on the machine that drives the browser.

```sh
pnpm add -g @testmuai/kane-cli@0.10.4
pnpm dlx @testmuai/kane-cli-skill@0.1.5 install
kane-cli whoami
```

If Kane reports no authenticated account, run `kane-cli login --oauth` and complete browser sign-in. Run `kane-cli whoami` again. Check the selected Test Manager project with `kane-cli config show`. The skill installer includes Codex. A new Codex chat picks up the installed skill.

Start the application with its normal configuration and a disposable database. The [whiteboard guide](whiteboard.md) describes storage and authentication. For teacher checks, configure the real services described in the [teacher guide](teacher.md). Open an isolated Chrome window, then sign in to **the application** there.

```sh
export KANE_URL=http://localhost:8080/whiteboard
export KANE_CDP_ENDPOINT=http://127.0.0.1:9222
kane_profile=$(mktemp -d)
google-chrome --user-data-dir="$kane_profile" --remote-debugging-port=9222 "$KANE_URL"
```

Use a second terminal with the same two exported variables for the checks. The CDP endpoint attaches Kane to that signed-in browser. Keep it bound to loopback. Kane can also launch its own browser when the endpoint is unset. For an unattended environment with its own test authentication, set `KANE_HEADLESS=1` when using that launch mode.

## Run a check

| Command                                      | What Kane verifies                                                                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --silent run verify:kane classroom`    | The canvas opens, the teacher question field accepts text, and the submit control becomes usable without an AgentKitProvider crash. |
| `pnpm --silent run verify:kane math`         | The teacher writes the factorization and both roots of x² − 5x + 6 = 0 on a fresh canvas.                                           |
| `pnpm --silent run verify:kane persistence`  | A uniquely named drawing and its matching canvas text survive a real page reload.                                                   |
| `pnpm --silent run verify:kane interruption` | Stop interrupts an active lesson, the follow-up gets a new answer, and the old lesson adds no further rows.                         |

Each command starts one desktop Kane objective in agent mode. The command prints the evidence directory immediately and streams step updates and the terminal verdict to stderr while Kane drives Chrome. The default is `~/.local/state/super-acharya/kane` on Linux, or the corresponding directory under `XDG_STATE_HOME`. Set `KANE_EVIDENCE_DIR` to choose another directory outside the checkout. Each run gets its own directory and the exact Kane output in `events.ndjson` and `kane.stderr.log`. After completion, stdout and `verdict.json` contain the result.

A pass requires a successful process exit, one final passing Kane verdict and no failed step. An interrupted, malformed or incomplete run fails the command. A failed check can be caused by a missing app session or an unavailable provider. Review the recorded browser state before attributing the failure to application code. The `confirmed_bug` outcome requires Kane's explicit product-bug classification.

## Use the evidence in Codex

Ask Codex to run the check for the changed workflow. Read its verdict and the failed step, then inspect the screenshot, browser console and network evidence. Kane prints the sealed evidence-pack path in `kane.stderr.log` and the verdict includes the session directory when Kane supplies it. Open the pack locally with `kane-cli evidence serve <pack>`. Correct the identified cause, rerun the same check and compare both verdicts. Raw evidence can contain session information and classroom content. Keep it local and review any recording before sharing.

For a continuous Linux recording, place the signed-in test Chrome window beside the terminal running the pnpm command. On GNOME, start the screen recorder with Ctrl+Alt+Shift+R and select the screen containing both windows. Start the check, keep recording through the Codex correction and the retry, then stop the recorder and save the video alongside the two verdicts. The terminal streams Kane's actual steps while it drives the browser.
