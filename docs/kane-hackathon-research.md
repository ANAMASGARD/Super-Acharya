# Super Acharya and the KaneCLI Online Hackathon

## Entry eligibility

**The existing Super Acharya repository does not meet the entry rule.** The organizer requires a repository initialized on or after 12 November 2026, checks commit history and explicitly excludes old codebases. Local Git history starts on 7 November at 14:20 IST. The private Excalidraw classroom landed on 8 November and the cancellable teacher on 9 November. Copying that implementation into a new repository would still submit a pre-event codebase. [Organizer brief, “Built during the event”][brief] · [Root commit][root] · [Whiteboard commit][board] · [Teacher commit][teacher]

A distinct workflow built from scratch during the event is a plausible entry. For example, implement a tool that takes a developer's acceptance condition, runs Kane on a small, newly built fixture and gives Codex the failed assertion and screenshot. Show the repair and repeat the same check. The brief explicitly welcomes workflows. It leaves the case of using a pre-existing product as the sole test target unspecified, and reserves eligibility decisions to TestMu AI. [Challenge, judging and FAQ][brief]

## Running the feedback loop

The installed Kane CLI package is version 0.10.4. Codex CLI is version 0.162.1. An agent can run `kane-cli run "<objective with a starting URL and a final visible assertion>" --agent` and read the final status. Check the process exit status as well. A startup or authentication error means the product was never tested. For a reusable test, Kane's assurance commands can derive a runnable test from a written requirement. Rerun that same test after a fix. [Kane package][kane-package] · [Kane run and design guide][kane-skill] · [Completion semantics][events]

Codex can read Kane's result in the same coding session. For a scripted handoff, the installed `codex exec --help` documents reading a prompt from stdin and attaching a screenshot using `--image`. Give Codex the observed result, the expected result and the relevant screenshot. Inspect the resulting change and replay the original assertion. A real pass that confirms something meaningful also meets the brief's verification bar. [Codex CLI][codex] · [Judging criteria][brief]

## Evidence and video

For each completed run, Kane documents a sealed `.evidence` archive with per-step results, screenshots, console/network logs and failure details. Inspect it with `kane-cli evidence serve <pack>`. The validation command checks archive integrity. Saved-test recordings support action replay. The documented pack layout does not promise a continuous audiovisual demo. For a YouTube submission, record the visible classroom or fixture, Kane result and Codex response together. This GNOME installation exposes interactive screencast via **Ctrl+Shift+Alt+R** and documents WebM output. Check the saved picture and narration before uploading. [Evidence format and viewer][evidence] · [Saved-test recordings][replay] · [GNOME recording shortcut][shortcut] · [GNOME screencast format][recording]

The deadline is **19 November 2026 at 11:59 PM IST**. The organizers request same-email registration and credit claim, a Kane flow, a public GitHub repository, a description, a roughly 3–5 minute YouTube demo and two distinct public posts. The live URL is optional. Judges need working access where required and a recorded run or backup deployment for third-party dependencies. This review inspected the supplied rules, Git objects and local tool documentation. It produced no test result or recording. [Submission instructions and FAQ][brief]

[brief]: </home/linux/.codex/attachments/51e6aafc-6489-44ba-b618-b9e8cc1f7647/Pasted text.txt>
[root]: https://github.com/ANAMASGARD/SuperAcharya/commit/046101e72ff373155c6eee7f4d7132b614ef1029
[board]: https://github.com/ANAMASGARD/SuperAcharya/commit/958f50f7d7fa0d068c48d6872d2f19721c1daae7
[teacher]: https://github.com/ANAMASGARD/SuperAcharya/commit/fd6f470837426a275f2aa01c635bc82c920d6314
[kane-package]: /home/linux/.local/share/pnpm/global/5/node_modules/@testmuai/kane-cli/package.json
[kane-skill]: /home/linux/.agents/skills/kane-cli/SKILL.md
[events]: /home/linux/.agents/skills/kane-cli/references/parsing.md
[codex]: /home/linux/.local/lib/node_modules/@openai/codex/package.json
[evidence]: /home/linux/.agents/skills/kane-cli/references/evidence.md
[replay]: /home/linux/.agents/skills/kane-cli/references/testmd.md
[shortcut]: /usr/share/glib-2.0/schemas/org.gnome.shell.gschema.xml
[recording]: /usr/share/dbus-1/interfaces/org.gnome.Shell.Screencast.xml
