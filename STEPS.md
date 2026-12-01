# Build steps

Run kit: Page. Add-ons: none. How it runs, and the rules every step keeps: `AGENTS.md`.

Stack: One web page in your product folder: HTML, CSS and JavaScript, with sample data in a file. Anything saved stays in the browser, served on localhost. There is no server.

Counting the success mark: Counting starts in Session 3 (Launch), when the MVBP goes live. A count kept in one browser can't count other people.

Each step serves the tests `BRIEF.md` words, and is ticked here once its check passed and it was committed.

- [x] Step 1: The hello screen runs, and Claude can see it
  - Check: Open the app at its localhost address and read the hello screen's heading, word for word.
  - Serves: the hello screen (no criterion). Phase: setup. Touches: index.html.
- [x] Step 2: Add the sample data and show the sample product to pick
  - Check: Open the app on localhost. See one sample product card for a smart alarm clock. See the word sample on it.
  - Serves: Test 1. Phase: foundation. Touches: sample-data.js, index.html, app.js.
- [ ] Step 3: Picking the product shows the sample notice of the proposed tariff rise
  - Check: Open the app on localhost. Pick the smart alarm clock. See the notice with the rate going from 37.5% to 45%. See the word sample next to its dates and rates.
  - Serves: Test 1. Phase: core flow. Touches: app.js, index.html.
- [ ] Step 4: A button on the notice opens the plan with 2 or 3 ways to respond
  - Check: Open the app on localhost. Pick the clock. Tap the button to see the plan. See 2 or 3 ways to respond, each with a cost marked sample.
  - Serves: Test 2. Phase: core flow. Touches: app.js, index.html.
- [ ] Step 5: The ask button at the end of the plan shows the not-built-yet message
  - Check: Open the app on localhost. Pick the clock and open the plan. See the button "Get notices for my products". Tap it and see "Notices for your own products aren't built yet." on the page.
  - Serves: Test 3, Test 4. Phase: core flow. Touches: app.js, index.html.
- [ ] Step 6: Apply the look: green and blue colour coding, organized sections, one section shown at a time
  - Check: Open the app on localhost. See green and blue colours. See the product, notice and plan as separate sections, one at a time.
  - Serves: Test 1, Test 2. Phase: polish. Touches: styles.css, index.html.
