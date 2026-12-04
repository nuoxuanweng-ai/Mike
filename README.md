# Landit

Landit helps small and mid-size US importers without an in-house compliance team see which federal rules may apply to a product before they import it, starting with consumer electronics and children's products.

General information, not legal advice. Confirm requirements with a licensed customs broker or the relevant agency.

## Run it

From this folder:

```
npx --yes serve@14.2.4 . -l tcp://127.0.0.1:3000 --no-port-switching
```

Then open http://localhost:3000. It must be served (not opened as a file) because content loads from `content/*.json`.

## Where things live

| File | What it is |
|---|---|
| `theme.css` | Every colour, font, size and timing. Change the palette here. |
| `styles.css` | Layout and components, built only from `theme.css` variables. |
| `content/categories.json` | Filter categories: label, group, match keywords, linked sample products. |
| `content/entries.json` | Rules content and the official sources it cites. |
| `classify.js` | Matches a search to categories. Swap in a smarter classifier here. |
| `landing.js` | Landing page, menu, filters, results, simple pages. |
| `app.js`, `forecast.js`, `sample-data.js`, `more-products.js` | Illustrative sample product pages: tariff notice, plans, forecast. |
| `hts.js` | HTS code detection, lookup and rate inheritance (4, 6, 8 or 10 digits, dots optional). |
| `content/hts.json` | Official USITC HTS lines for the headings Landit covers. Generated, don't edit by hand. |
| `content/hts-suggestions.json` | Landit's keyword hints from product names to likely codes. Suggestions, not official classifications. |
| `scripts/fetch-hts.py` | Refreshes `content/hts.json` from the USITC HTS REST API. |
| `content/section301.json` | Which Section 301 (China) lists cover each code Landit holds, with heading, note, rate and exclusions. Generated, don't edit by hand. |
| `scripts/fetch-section301.py` | Refreshes `content/section301.json` from the official HTS Chapter 99 PDF and Chapter 99 lines. |
| `dashboard/data.js` | CSV template, parsing, and browser storage (localStorage). |
| `dashboard/sample-company.js` | The fictional sample company (8 SKUs, 30 months). |
| `dashboard/forecast-model.js` | Forecast: trend plus seasonality, and the "with changes" scenario. Swap in a better model here. |
| `dashboard/plans.js` | Exposure, impact math and action plans. |
| `dashboard/charts.js` | Accessible SVG line and bar charts with tooltips, text summaries and data tables. |
| `dashboard/dashboard.js` | The `#/dashboard` page and its five views. |
| `assets/fonts/` | Self-hosted Cormorant Garamond and Inter (SIL Open Font License). |

## Content rules

- Every regulatory claim cites a source id in `content/entries.json`. Sources with `"verified": false`, and lines with a `"todo"` field, show **TODO: verify** on screen.
- Never add a rule number, limit or date without an official source.
- Sample product pages use made-up brands and data and are labelled "Sample / illustrative data".

## Add a category (e.g. Cosmetics)

1. Add `--accent-cosmetics`, `--accent-cosmetics-ink` and `--accent-cosmetics-fill` to `theme.css` (placeholders are there, commented out). Keep white-on-fill and ink-on-tint at 4.5:1 or more.
2. Add the category to `content/categories.json` with `"group": "Highly regulated products"` and its keywords.
3. Add its entries to `content/entries.json`.

## Logo

The wordmark is text in `index.html`. To use a file, put it at `assets/logo.svg` and follow the comment next to the wordmark.

## HTS data

Search accepts a product name or an HTS code. Codes come from `content/hts.json`, a local copy of the official USITC Harmonized Tariff Schedule for the covered headings. The file records its release and fetch date. To refresh it:

```
python3 scripts/fetch-hts.py
```

To cover more headings, add them to `HEADINGS` in that script and to `htsHeadings` in `content/categories.json`. Never type a rate by hand: a code with no official rate shows "Rate not verified".

### Section 301 (China) lists

Each code page shows which Section 301 lists cover it if the goods are from China, with the list, the extra rate, the Chapter 99 heading, the HTS note and the Federal Register notice, plus any USTR exclusion still in force and the date the lists were last updated. Run it after `fetch-hts.py`, whenever a new HTS revision comes out:

```
python3 -m pip install pypdf        # once
python3 scripts/fetch-section301.py
```

The script reads the lists straight from the official text (U.S. notes 20 and 31 to Chapter 99, subchapter III) and stops if the wording has changed rather than guess. It covers List 1, 2, 3 and 4 (9903.88.01, .02, .03, .04, .15), the 2024 four-year review increases (9903.91.xx) and the exclusions in 9903.88.69 and .70. It doesn't add rates together when a code is on more than one list, and it doesn't cover other extra duties (other Chapter 99 measures, antidumping or countervailing duties): every result says so and links to CBP's trade remedies page.

## Dashboard and your data

`#/dashboard` takes a CSV of monthly sales per SKU (download the template from the page) or a fictional sample company. The data stays in the browser's localStorage under `landit.dashboard.v1` (what-if changes under `landit.scenarios.v1`). Nothing is sent to a server. "Remove my data" clears both keys.

The tariff changes in the exposure, forecast and plans views are either sample scenarios from the illustrative product pages (labelled "Sample scenario, not a real rule change") or what-ifs the user types in. Plans are suggestions based on the user's data, not legal or financial advice.
