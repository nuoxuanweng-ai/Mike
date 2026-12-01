# Check

Round 1, 2026-12-01. Run in a fresh context (a separate checker), Claude looked at the app in a browser itself. The check never edits code, and the builder saying done never counts as a pass. Build's page script writes this file from the recorded round; never edit it by hand.

## Results

- PASS: When the person opens the page and picks the sample product, then the page shows a sample notice of a proposed tariff rise on the clock, from 37.5% to 45%. The word sample sits next to its dates and rates. (Test 1)
  - Claude looked in the browser: Opened http://localhost:3000, confirmed build-id build-btorxmhpic, and clicked "Pick this product" on the smart alarm clock card. Seen: "Sample notice", "Proposed tariff rise on alarm clocks from China", "37.5% to 45%" with "(sample rates)", and each date followed by "(sample)".
- PASS: When the person taps the button to see the plan, then the page shows 2 or 3 ways to respond, each with a cost marked sample (Test 2)
  - Claude looked in the browser: From the notice, clicked "See your plan". Seen: Three ways under "Ways to respond", each cost ending "(sample)", e.g. "Cost: $18,000 more cash up front (sample)".
- PASS: When the person reaches the end of the plan, then the page shows a button for the ask (Test 3)
  - Claude looked in the browser: Read the end of the plan section below the three ways. Seen: "Want notices like this for the products you import?" then a button "Get notices for my products".
- PASS: When the person taps the button to get notices for their products, then the page shows a message that this isn't built yet, and nothing else happens (Test 4)
  - Claude looked in the browser: Clicked "Get notices for my products"; checked the address stayed http://localhost:3000/. Seen: A message under the button: "Notices for your own products aren't built yet." The page stayed the same otherwise.

## Empty and bad input on the core flow

- No input on this flow. The flow has no input boxes, only buttons.

## Secrets and packages

Secrets in tracked files: none found. Packages that don't exist: none. Libraries not allowed in Session 2: none.

## Gaps

None against the criteria.

## Earlier rounds

none, this is the first round
