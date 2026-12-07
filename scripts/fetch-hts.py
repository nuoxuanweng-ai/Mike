#!/usr/bin/env python3
"""Build content/hts.json from the official USITC HTS data (hts.usitc.gov REST export).

Run from the project folder:   python3 scripts/fetch-hts.py

It downloads the HTS lines for the headings Mike covers, plus the Chapter 99 lines
their footnotes point to (for example Section 301 headings), and writes them as-is.
Descriptions and rates are copied word for word; nothing is computed or guessed.
Uses curl so it works with the system's certificates.
"""
import json, re, subprocess, sys, datetime, os

API = "https://hts.usitc.gov/reststop"

# Headings to include, grouped by Mike category. Edit this list to cover more products.
HEADINGS = {
    "consumer-electronics": [
        "8504.40",  # static converters: chargers, power supplies
        "8507.60",  # lithium-ion accumulators (power banks are often classified here)
        "8517.13",  # smartphones
        "8517.62",  # machines for reception/transmission of data (smartwatches, routers)
        "8518",     # microphones, loudspeakers, headphones, earphones
        "8519",     # sound recording or reproducing apparatus
        "8471.30",  # portable computers
        "8471.60",  # input/output units (keyboards, mice)
        "8525.89",  # cameras
        "8528",     # monitors, projectors, televisions
        "8544.42",  # cables fitted with connectors
        "8806",     # unmanned aircraft (drones)
        "9102",     # wrist watches
        "9105",     # clocks
    ],
    "childrens-products": [
        "9503",     # toys, puzzles, dolls
        "9504.50",  # video game consoles (also electronics)
        "8715",     # baby carriages (strollers) and parts
        "6401",     # waterproof footwear (rain boots)
        "6402",     # other footwear, rubber or plastics
        "6111",     # babies' garments, knitted
        "6209",     # babies' garments, not knitted
        "9401.20",  # seats for motor vehicles (car seats)
    ],
    # Not in a Mike category yet; held so the Loftie class-demo products have their official lines.
    "other": [
        "9405",     # luminaires and lighting fittings (bedside lamps, night lights)
        "6307.90",  # other made up textile articles (sleep masks are often classified here)
    ],
}


def curl_json(url):
    out = subprocess.run(["curl", "-s", "-m", "90", "--compressed", url], capture_output=True, text=True)
    if out.returncode != 0 or not out.stdout.strip():
        raise RuntimeError("No data from " + url)
    return json.loads(out.stdout)


def export(code_from, code_to):
    return curl_json(f"{API}/exportList?from={code_from}&to={code_to}&format=JSON&styles=false")


def digits(code):
    return re.sub(r"\D", "", code or "")


def strip(text):
    return re.sub(r"<[^>]+>", "", text or "").strip()


def heading_range(h):
    d = digits(h)
    # exportList is inclusive: ask from the heading to its last possible 10-digit line.
    return h, (d + "9" * (10 - len(d)))


def main():
    release = curl_json(f"{API}/releaseList")
    current = next((r for r in release if r.get("status") == "current"), release[0])

    # Keep each heading's rows in the official order: a line's parents are the lines above it
    # with a smaller indent. Uncoded rows (e.g. "Power supplies:") are kept, as they are part
    # of the official description.
    blocks = []   # [(heading, category, [rows])]
    for cat, heads in HEADINGS.items():
        for h in heads:
            frm, to = heading_range(h)
            rows = export(frm, to)
            kept, inside = [], False
            for r in rows:
                code = r.get("htsno") or ""
                if code:
                    inside = digits(code).startswith(digits(h))
                if inside:
                    kept.append(r)
            while kept and not kept[-1].get("htsno"):   # a trailing uncoded row belongs to the next heading
                kept.pop()
            blocks.append((h, cat, kept))
            print(f"{h}: {len(kept)} rows", file=sys.stderr)
    # The 4-digit heading line gives context for headings listed at 6 digits (e.g. 8504 for 8504.40).
    heading4 = {}
    for h, _, _ in blocks:
        h4 = digits(h)[:4]
        if h4 not in heading4:
            for r in export(h4, h4 + "000000"):
                if digits(r.get("htsno")) == h4:
                    heading4[h4] = r
                    break
    lines = {}
    for _, _, rows in blocks:
        for r in rows:
            if r.get("htsno"):
                lines[r["htsno"]] = r

    # Follow footnotes to Chapter 99 (e.g. "See 9903.88.03.")
    ch99 = set()
    for r in lines.values():
        for f in r.get("footnotes") or []:
            for m in re.findall(r"99\d\d\.\d\d\.\d\d", strip(f.get("value", ""))):
                ch99.add(m)
    ch99_lines = {}
    for code in sorted(ch99):
        rows = export(code, digits(code))
        for r in rows:
            if digits(r.get("htsno")) == digits(code):
                ch99_lines[code] = r
    print(f"Chapter 99 lines referenced: {len(ch99)}, found: {len(ch99_lines)}", file=sys.stderr)

    def clean(r):
        return {
            "code": r.get("htsno"),
            "indent": int(r.get("indent") or 0),
            "description": strip(r.get("description")),
            "units": r.get("units") or [],
            "general": strip(r.get("general")),
            "special": strip(r.get("special")),
            "other": strip(r.get("other")),
            "footnotes": [strip(f.get("value")) for f in (r.get("footnotes") or []) if strip(f.get("value"))],
        }

    data = {
        "_about": "Official US Harmonized Tariff Schedule lines, copied word for word from the USITC HTS export "
                  "(hts.usitc.gov/reststop). Do not edit by hand: re-run scripts/fetch-hts.py. "
                  "Rates are shown exactly as published. Additional duties not referenced in these lines "
                  "(for example country-specific Chapter 99 measures) are NOT included.",
        "source": {
            "label": "Harmonized Tariff Schedule of the United States, USITC",
            "url": "https://hts.usitc.gov/",
            "release": current.get("name"),
            "releaseTitle": current.get("title") or current.get("description"),
            "releaseStart": current.get("releaseStartDate"),
            "fetched": datetime.date.today().isoformat(),
        },
        "heading4": {k: clean(v) for k, v in heading4.items()},
        "headings": [{"heading": h, "category": cat, "rows": [clean(r) for r in rows]} for h, cat, rows in blocks],
        "chapter99": [clean(r) for r in ch99_lines.values()],
    }
    out = os.path.join(os.path.dirname(__file__), "..", "content", "hts.json")
    with open(out, "w") as fh:
        json.dump(data, fh, indent=1, ensure_ascii=False)
    print(f"Wrote {sum(len(b['rows']) for b in data['headings'])} rows and {len(data['chapter99'])} Chapter 99 lines to content/hts.json "
          f"({data['source']['release']})", file=sys.stderr)


if __name__ == "__main__":
    main()
