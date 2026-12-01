<!-- Build kit rules start here. Build's page script writes this part; never edit it by hand. -->
# Build rules for this product

One feature, built step by step in Session 2 of the AI Build Lab for Founders (Berkley Center for Entrepreneurship, NYU Stern), with Build's commands, which hold the full loop. `BRIEF.md` says what is built and why, `STEPS.md` holds the steps with their checks, and `CHECK.md` the last check: Build's page script writes them, `CLAUDE.md` and this section, so never edit them by hand.

## Running the app

- Run kit: Page. Add-ons: none.
- How it runs: the app: `npx --yes serve@14.2.4 product -l tcp://127.0.0.1:3000 --no-port-switching`, from the idea folder, seen at http://localhost:3000. The student starts it in their own terminal, or the Code tab starts it from .claude/launch.json.
- Always open the app on localhost, never as a file: browsers block parts of a page opened as a file.
- Every page keeps this line in its head, the product marker: `<meta name="build-id" content="build-btorxmhpic">`. Before looking, Build checks the address shows it, so another app on the same port is never looked at as this one.
- Every message is text on the page, never a pop-up (alert, confirm, prompt), and every form has novalidate, so every browser tool can read it.

## Every builder here

- One step at a time. Run each check exactly as written and look at the app yourself: "done" is never evidence. Never edit, weaken or skip a check or a test. After two failed fixes, stop and start a fresh session. The builder never grades its own work.
- Sample data only, with "sample" next to anything that looks like a real fact. No login, payments, or a login, payment or AI-key library. Test data is test@example.com. A new package must exist on its registry first.
- No secrets. If one is ever needed it goes in `.env` only: never in an `EXPO_PUBLIC_` variable (anyone can read those from the app), in the code or in the chat.
- No interview notes, `discovery.json`, names or contact details here: a person is a role. Saves stay on this laptop, with no git remote (GitHub is Session 3).
- A rule of your own goes in this file, outside Build's section; no other instruction file.
<!-- Build kit rules end here. -->
