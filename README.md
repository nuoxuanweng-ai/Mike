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
