#!/usr/bin/env python3
"""Build content/section301.json: which Section 301 (China) tariff lists cover the codes Landit holds.

Run from the project folder, after scripts/fetch-hts.py:
    python3 -m pip install pypdf        (once)
    python3 scripts/fetch-section301.py

Source: the official Harmonized Tariff Schedule, Chapter 99, as published by the USITC for the
current release. The lists of covered codes live in the chapter's U.S. notes:
  note 20(b)      heading 9903.88.01   USTR List 1
  note 20(d)      heading 9903.88.02   USTR List 2
  note 20(f), (g) headings 9903.88.03 and 9903.88.04   USTR List 3
  note 20(s)      heading 9903.88.15   USTR List 4 (the part still in force; 9903.88.16 is suspended)
  note 31         headings 9903.91.xx  increases from USTR's 2024 four-year review
  note 20(vvv), (www)  product exclusions granted by USTR (headings 9903.88.69 and 9903.88.70)
Rates and dates are read from the Chapter 99 lines themselves (hts.usitc.gov export), never typed in.
If the official wording changes so a list can't be found, the script stops rather than guess.
"""
import json, re, subprocess, sys, datetime, os, tempfile

API = "https://hts.usitc.gov/reststop"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Federal Register notices that created each list (checked on federalregister.gov).
NOTICES = {
    "9903.88.01": ("83 FR 28710 (Jun 20, 2018)", "https://www.federalregister.gov/documents/2018/06/20/2018-13248/notice-of-action-and-request-for-public-comment-concerning-proposed-determination-of-action-pursuant"),
    "9903.88.02": ("83 FR 40823 (Aug 16, 2018)", "https://www.federalregister.gov/documents/2018/08/16/2018-17709/notice-of-action-pursuant-to-section-301-chinas-acts-policies-and-practices-related-to-technology"),
    "9903.88.03": ("83 FR 47974 (Sep 21, 2018)", "https://www.federalregister.gov/documents/2018/09/21/2018-20610/notice-of-modification-of-section-301-action-chinas-acts-policies-and-practices-related-to"),
    "9903.88.04": ("83 FR 47974 (Sep 21, 2018)", "https://www.federalregister.gov/documents/2018/09/21/2018-20610/notice-of-modification-of-section-301-action-chinas-acts-policies-and-practices-related-to"),
    "9903.88.15": ("84 FR 43304 (Aug 20, 2019)", "https://www.federalregister.gov/documents/2019/08/20/2019-17865/notice-of-modification-of-section-301-action-chinas-acts-policies-and-practices-related-to"),
    "9903.91": ("89 FR 76581 (Sep 18, 2024)", "https://www.federalregister.gov/documents/2024/09/18/2024-21217/notice-of-modification-chinas-acts-policies-and-practices-related-to-technology-transfer"),
}

# (heading, list name, note, kind, start marker, end marker). Markers are quoted from the official text.
LISTS = [
    ("9903.88.01", "List 1", "U.S. note 20(b)", "table", "(b) Heading 9903.88.01 applies", "(c) For the purposes of heading 9903.88.02"),
    ("9903.88.02", "List 2", "U.S. note 20(d)", "table", "(d) Heading 9903.88.02 applies", "(e) For the purposes of heading 9903.88.03"),
    ("9903.88.03", "List 3", "U.S. note 20(f)", "table", "(f) Heading 9903.88.03 applies", "(g) For the purposes of heading 9903.88.04"),
    ("9903.88.04", "List 3", "U.S. note 20(g)", "items", "(g) For the purposes of heading 9903.88.04", "(h) The U.S. Trade Representative determined"),
    ("9903.88.15", "List 4", "U.S. note 20(s)(i)", "table", "(s) Heading 9903.88.15 applies to:", "(ii) the following products of China:"),
    ("9903.88.15", "List 4", "U.S. note 20(s)(ii)", "items", "(ii) the following products of China:", "(t) For the purposes of heading 9903.88.16"),
]
NOTE20_START = "20. (a) For the purposes of heading 9903.88.01"
NOTE31_START = "31. (a) As provided in headings 9903.91.01"
NOTE31_END = "32. Action Applicable to Imports of Fine Denier Polyester Staple Fiber"
EXCL_STARTS = ["(vvv) (i) The U.S.Trade Representative", "(www) The U.S. Trade Representative"]

MONTHS = {m: i + 1 for i, m in enumerate(["January", "February", "March", "April", "May", "June", "July",
                                         "August", "September", "October", "November", "December"])}


def curl(args):
    out = subprocess.run(["curl", "-s", "-m", "180", "--compressed"] + args, capture_output=True)
    if out.returncode != 0:
        raise RuntimeError("Download failed: " + " ".join(args))
    return out.stdout


def digits(s):
    return re.sub(r"\D", "", s or "")


def iso(text):
    m = re.match(r"([A-Z][a-z]+) (\d{1,2}), (\d{4})", text)
    return "%s-%02d-%02d" % (m.group(3), MONTHS[m.group(1)], int(m.group(2))) if m else None


# Codes in the PDF's tables run together ("8518.21.008518.22.00"). A code is 8 digits unless
# the next characters are two more digits and then the start of another code (or the end).
CODE = re.compile(r"(\d{4})\.(\d{2})\.(\d{2})(\d{2})?(?=\d{4}\.\d{2}\.|[^\d.]|\.(?!\d)|$)")


def codes_in(text):
    return [m.group(1) + m.group(2) + m.group(3) + (m.group(4) or "") for m in CODE.finditer(text)]


def section(text, start, end, after=0):
    i = text.find(start, after)
    if i < 0:
        sys.exit("Couldn't find the start of a list: %r. The official wording may have changed; check by hand." % start)
    j = text.find(end, i + len(start))
    if j < 0:
        sys.exit("Couldn't find the end of a list: %r." % end)
    return text[i:j], i


def parse_items(text):
    """Numbered items like '2. Machines ... provided for in [subheading] 8517.62.00, except for ... 8517.62.0090;'."""
    rules = []
    for item in re.split(r"\n(?=\d+\. )", text)[1:]:
        flat = re.sub(r"\s+", " ", item)
        m = re.search(r"provided for in (?:\[subheading\] |subheading )?(\d{4}\.\d{2}\.\d{2})\b", flat)
        if not m:
            continue
        base = digits(m.group(1))
        rest = flat[m.end():]
        excepts = [c for c in codes_in(rest.split("except", 1)[1]) if len(c) == 10] if "except" in rest else []
        rules.append({"code": base, "except": excepts, "text": flat.strip().rstrip(";.")})
    return rules


def row_rate(row):
    m = re.search(r"(?:\+|plus)\s*([\d.]+%)", row.get("general") or "")
    return "+" + m.group(1) if m else None


def row_dates(row):
    d = re.sub(r"\s+", " ", row.get("description") or "")
    start = re.search(r"on or after (?:12:01 a\.m\. [a-z ]+time on )?([A-Z][a-z]+ \d{1,2}, \d{4})", d)
    end = re.search(r"(through|before) ([A-Z][a-z]+ \d{1,2}, \d{4})", d)
    return (iso(start.group(1)) if start else None, iso(end.group(2)) if end else None,
            end.group(1) if end else None)


def main():
    hts = json.load(open(os.path.join(ROOT, "content", "hts.json")))
    release = hts["source"]["release"]
    try:
        import pypdf
    except ImportError:
        sys.exit("This script needs pypdf to read the official PDF. Install it once with:  python3 -m pip install pypdf")

    pdf_url = f"{API}/file?release={release}&filename=Chapter%2099"
    print("Downloading Chapter 99 for", release)
    with tempfile.NamedTemporaryFile(suffix=".pdf") as tmp:
        tmp.write(curl([pdf_url]))
        tmp.flush()
        reader = pypdf.PdfReader(tmp.name)
        text = "\n".join((p.extract_text() or "") for p in reader.pages)
    if "Harmonized Tariff Schedule" not in text[:5000] and len(text) < 100000:
        sys.exit("The downloaded file doesn't look like the HTS Chapter 99 PDF.")

    rows = {}
    for lo, hi in (("9903.88", "9903.89"), ("9903.91", "9903.92")):
        for r in json.loads(curl([f"{API}/exportList?from={lo}&to={hi}&format=JSON&styles=false"])):
            if r.get("htsno"):
                rows[r["htsno"]] = r

    actions, rules = [], []
    today = datetime.date.today().isoformat()

    def add_action(heading, name, note):
        r = rows.get(heading)
        if not r:
            sys.exit("Heading %s isn't in the current schedule." % heading)
        start, end, end_kind = row_dates(r)
        notice = NOTICES.get(heading) or NOTICES.get(heading[:7])
        actions.append({"heading": heading, "name": name, "note": note, "rate": row_rate(r),
                        "effective": start, "ends": end, "endKind": end_kind,
                        "notice": {"label": notice[0], "url": notice[1]} if notice else None})
        return len(actions) - 1

    base = text.find(NOTE20_START)
    if base < 0:
        sys.exit("Couldn't find U.S. note 20 (Section 301, China) in Chapter 99.")
    for heading, name, note, kind, start, end in LISTS:
        body, _ = section(text, start, end, base)
        a = add_action(heading, name, note)
        if kind == "table":
            found = [c for c in codes_in(body) if len(c) == 8]
            rules += [{"a": a, "code": c, "except": []} for c in found]
        else:
            found = parse_items(body)
            rules += [{"a": a, "code": r["code"], "except": r["except"]} for r in found]
        print("  %s %s %s: %d entries" % (heading, name, note, len(found)))

    # Note 31: increases from USTR's 2024 four-year review, one subdivision per heading.
    note31, _ = section(text, NOTE31_START, NOTE31_END)
    parts = list(re.finditer(r"\((?:[a-z]|i{1,3})\) Heading (9903\.91\.\d\d) applies", note31))
    for k, m in enumerate(parts):
        body = note31[m.start(): parts[k + 1].start() if k + 1 < len(parts) else len(note31)]
        heading = m.group(1)
        r = rows.get(heading)
        if not r or not row_rate(r):
            continue
        _s, ends, kind = row_dates(r)
        if ends and (ends < today or (ends == today and kind == "before")):
            print("  %s note 31: ended %s, skipped" % (heading, ends))
            continue
        a = add_action(heading, "2024 four-year review increase", "U.S. note 31")
        found = [c for c in codes_in(body) if c[:4] != "9903"]
        rules += [{"a": a, "code": c, "except": []} for c in found]
        print("  %s note 31: %d entries" % (heading, len(found)))

    # Exclusions USTR granted for particular products (only (vvv) and (www) are still in force).
    exclusions = []
    for start in EXCL_STARTS:
        i = text.find(start, base)
        if i < 0:
            sys.exit("Couldn't find the exclusion list starting %r." % start)
    vvv = text.find(EXCL_STARTS[0], base)
    www = text.find(EXCL_STARTS[1], vvv)
    end = re.compile(r"\n\([a-z]{1,3}\) (?!The U\.S)").search(text, www + 10).start()
    blocks = re.split(r"\n(?=\((?:vvv\) \(i|ii|iii|iv|www)\) The U\.S\.)", text[vvv:end])
    for block in blocks:
        flat_intro = re.sub(r"\s+", " ", block[:1500])
        hx = re.search(r"as provided in heading (9903\.88\.\d\d)", flat_intro)
        hf = re.search(r"additional duties provided for in headings? ((?:9903\.\d\d\.\d\d(?:, | or | and |, or |, and )?)+)", flat_intro)
        if not hx:
            continue
        xr = rows.get(hx.group(1))
        _, until, _k = row_dates(xr) if xr else (None, None, None)
        from_headings = re.findall(r"9903\.\d\d\.\d\d", hf.group(1)) if hf else []
        for item in re.split(r"\n(?=\(\d+\) )", block)[1:]:
            flat = re.sub(r"\s+", " ", item).strip()
            codes = sorted(set(c for c in codes_in(flat) if len(c) == 10))
            desc = re.sub(r"^\(\d+\) ", "", flat)
            desc = re.split(r" \(described in", desc)[0].strip()
            if re.fullmatch(r"[\d.]+", desc):
                desc = ""  # the whole statistical line is excluded
            exclusions.append({"heading": hx.group(1), "from": from_headings, "until": until,
                               "text": desc[:300], "codes": codes})
    print("  exclusions in force:", len(exclusions))

    # Match every code Landit holds.
    ours = sorted(set(digits(r["code"]) for h in hts["headings"] for r in h["rows"] if r.get("code")))
    matches, excl = {}, {}
    for d in ours:
        for r in rules:
            c = r["code"]
            if len(c) == 8 and len(d) >= 8 and d[:8] == c:
                if len(d) == 10 and d in r["except"]:
                    continue
                scope = "some" if (r["except"] and len(d) < 10) else "all"
            elif len(c) == 10 and d == c:
                scope = "all"
            elif len(d) < len(c) and c.startswith(d):
                scope = "some"
            else:
                continue
            lst = matches.setdefault(d, [])
            hit = next((x for x in lst if x["a"] == r["a"]), None)
            if hit:
                if scope == "all":
                    hit["s"] = "all"
                if r["except"]:
                    hit["except"] = sorted(set(hit.get("except", []) + r["except"]))
            else:
                x = {"a": r["a"], "s": scope}
                if r["except"]:
                    x["except"] = r["except"]
                lst.append(x)
        for k, e in enumerate(exclusions):
            for c in e["codes"]:
                if d == c or (len(d) < 10 and c.startswith(d)):
                    excl.setdefault(d, [])
                    if k not in excl[d]:
                        excl[d].append(k)
    used = sorted(set(k for v in excl.values() for k in v))
    remap = {k: i for i, k in enumerate(used)}
    excl = {d: [remap[k] for k in v] for d, v in excl.items()}
    data = {
        "_about": "Section 301 (China) tariff lists for the codes in content/hts.json, read from the official HTS Chapter 99 "
                  "by scripts/fetch-section301.py. Do not edit by hand. 'a' points into actions; 's' is 'all' when the list "
                  "covers the whole code and 'some' when it covers only some codes under it.",
        "source": {
            "label": "HTS Chapter 99, subchapter III, U.S. notes 20 and 31, USITC",
            "url": pdf_url.replace(release, "currentRelease"),
            "release": release,
            "releaseTitle": hts["source"].get("releaseTitle"),
            "releaseStart": hts["source"].get("releaseStart"),
            "fetched": datetime.date.today().isoformat(),
            "ustr": "https://ustr.gov/issue-areas/enforcement/section-301-investigations/tariff-actions",
        },
        "actions": actions,
        "exclusions": [exclusions[k] for k in used],
        "matches": matches,
        "excluded": excl,
    }
    out = os.path.join(ROOT, "content", "section301.json")
    with open(out, "w") as fh:
        json.dump(data, fh, indent=1, ensure_ascii=False)
    print("Wrote", out, "-", len(matches), "of", len(ours), "codes are on a list;", len(excl), "have an exclusion")


if __name__ == "__main__":
    main()
