# Landit: working rules

The Build kit (Session 2) rules no longer apply here. Its steps are finished, and from now on this project is built freely. There's no step limit, no fixed run kit, and features don't have to fit the brief. `BRIEF.md`, `STEPS.md` and `CHECK.md` are kept only as a record of the first MVP.

## Running the app

- From the idea folder: `npx --yes serve@14.2.4 product -l tcp://127.0.0.1:3000 --no-port-switching`, then open http://localhost:3000 (or start it from `.claude/launch.json`).
- Open it on localhost, not as a file.
- If the app later needs a server, a framework or a database, change these lines to match.

## Rules we still keep

- **Honest numbers.** Any rate, date, cost or notice that hasn't been checked against a primary source (Federal Register, HTS, CBP) is labelled sample. Real brands sit next to sample tariff data, so keep the "not affiliated" note.
- **No secrets in code.** API keys go in `.env`, which stays out of git.
- **No interview notes or personal details** in this folder. A person is a role.
- **Save often.** Commit each working feature with a plain message. Pushing to GitHub is fine when we decide to.
- **Look before saying done.** Open the app and check the feature works.
