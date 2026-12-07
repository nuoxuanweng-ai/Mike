# Mike: working rules

The Build kit (Session 2) rules no longer apply here. Its steps are finished, and from now on this project is built freely. There's no step limit, no fixed run kit, and features don't have to fit the brief. `BRIEF.md`, `STEPS.md` and `CHECK.md` are kept only as a record of the first MVP.

## Running the app

- From this folder: `npx --yes serve@14.2.4 . -l tcp://127.0.0.1:3000 --no-port-switching`, then open http://localhost:3000.
- Open it on localhost, not as a file.
- If the app later needs a server, a framework or a database, change these lines to match.

## Rules we still keep

- **Honest numbers.** Any rate, date, cost or notice that hasn't been checked against a primary source (Federal Register, HTS, CBP, eCFR) is labelled sample. Rules content cites an official source for every claim or is marked `TODO: verify`.
- **No real brands next to sample data.** Sample product pages use fictional brands and carry the "Sample / illustrative data" tag.
  - **Class-demo exception (Loftie only).** For a class presentation, the dashboard may show Loftie, a real brand, as its demo company (`dashboard/demo-companies.js`). Real facts (prices from loftie.com, official HTS codes, public shipment records cited as a third-party source) are shown as-is. Every generated number carries "Illustrative, not Loftie's actual data." Loftie images come only from the user's saved copy of loftie.com and carry "Images © Loftie, used for class demonstration only." Before any public pitch, set `DEFAULT_COMPANY = "brightpath"` (the fictional company) in that file.
- **No secrets in code.** API keys go in `.env`, which stays out of git.
- **No interview notes or personal details** in this folder. A person is a role.
- **Save often.** Commit each working feature with a plain message. Pushing to GitHub is fine when we decide to.
- **Look before saying done.** Open the app and check the feature works.
