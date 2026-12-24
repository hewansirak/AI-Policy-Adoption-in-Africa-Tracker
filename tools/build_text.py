#!/usr/bin/env python3
"""Turns the policy PDFs into clean text, one string per page, for the search and the quotes.

Run:  python3 tools/build_text.py <folder with the PDFs>

Each PDF has the name of its record in data/texts.json, for example kenya.pdf.
The script writes data/text/<id>.json and updates the counts in data/texts.json.
It needs pdftotext (part of poppler) and, for Arabic, the Python package pypdf.
"""
import collections
import concurrent.futures
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import unicodedata

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"

# Marks that show nothing on the page but break a search: control codes, soft hyphens, direction marks, Arabic vowel signs.
INVISIBLE = re.compile("[\x00-\x08\x0e-\x1f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u0640\u064b-\u0652]")
BULLETS = re.compile("[\uf020-\uf0ff●▪■◾➢➤✓✔❖➔→◆◦○□∙·📍]")
LEADERS = re.compile("(?:[.…_٠\ufffd]\\s?){4,}|\ufffd")
PAGE_NUMBER = re.compile(r"^(page\s*)?[\divxlc]{1,5}(\s*(\||/|of|sur|de)\s*\d{1,3})?$", re.I)


def read_pages(pdf, language):
    text = subprocess.run(["pdftotext", "-q", str(pdf), "-"], capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    pages = text.decode("utf-8", "replace").split("\f")[:-1]
    return mend_arabic(pages, pdf) if "Arabic" in language else pages


def mend_arabic(pages, pdf):
    """Puts the letters of the Arabic lam-alef ligature back in the right order.

    pdftotext keeps the words in order but swaps the two letters of that ligature. pypdf spells the
    words correctly but mixes up lines that hold numbers. So the order comes from one, the spelling from the other.
    """
    from pypdf import PdfReader
    plain = lambda text: INVISIBLE.sub("", unicodedata.normalize("NFKC", text))
    words = set(re.findall("[\u0600-\u06ff]+", plain(" ".join(page.extract_text() for page in PdfReader(pdf).pages))))
    swapped = {re.sub("ل([اأإآ])", r"\1ل", word): word for word in words}
    mend = lambda match: match[0] if match[0] in words else swapped.get(match[0], match[0])
    lone_vowel_sign = re.compile(" [\u064b-\u0652]+ ?")
    return [tidy_arabic(re.sub("[\u0600-\u06ff]+", mend, plain(lone_vowel_sign.sub("", page)))) for page in pages]


def tidy_arabic(text):
    """Moves punctuation and brackets back beside the word they belong to, and mends what mend_arabic missed."""
    text = text.replace("اال", "الا")
    text = re.sub(r"([\u0600-\u06ff]و) ل(?=[\s.،])", r"\1ل", text)
    text = re.sub(r"\(([\s.،]*)\)[ ]?([A-Za-z][A-Za-z .'-]*[A-Za-z])", r"(\2)\1 ", text)
    text = re.sub(r"[ ]?([،؛:.])(\d[\d,]*)(?=\s|$)", r" \2\1", text)
    text = re.sub(r"[ ]+([،؛:.])(?=[\u0600-\u06ff])", r"\1 ", text)
    text = re.sub(r"(\d%?)(?=[\u0600-\u06ff])", r"\1 ", text)
    text = re.sub(r"(?<=[A-Za-z])(?=[\u0600-\u06ff])|(?<=[\u0600-\u06ff])(?=[A-Za-z])", " ", text)
    return text.replace("|", "•")


def lines_of(page):
    page = INVISIBLE.sub("", unicodedata.normalize("NFKC", page))
    page = LEADERS.sub(" … ", BULLETS.sub(" • ", page))
    return [line for line in (re.sub(r"\s+", " ", raw).strip() for raw in page.split("\n")) if line]


def without_headers(pages):
    """Drops page numbers, and the lines that repeat at the top or bottom of many pages."""
    shape = lambda line: re.sub(r"\d+", "#", line).lower()
    seen = collections.Counter(shape(line) for page in pages for line in set(page[:4] + page[-4:]))
    often = max(5, len(pages) * 0.2)
    drop = lambda line: PAGE_NUMBER.match(line) or seen[shape(line)] >= often
    result = []
    for page in pages:
        page = list(page)
        for edge in (0, -1):
            for _ in range(4):
                if page and drop(page[edge]):
                    page.pop(edge)
        result.append(page)
    return result


def join_lines(pages):
    """Joins lines into running text and mends words that were split at the end of a line."""
    words = collections.Counter(re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)*", " ".join(" ".join(page) for page in pages).lower()))

    def mend(match):
        first, second = match.group(1), match.group(2)
        # Keep the hyphen in words such as "decision-making", which the document also writes on one line.
        keep = words[f"{first}-{second}".lower()] > words[(first + second).lower()]
        return f"{first}-{second}" if keep else first + second

    split = re.compile(r"([^\W\d_]+)-\n([a-zà-ÿ][^\W\d_]*)")
    # pdftotext also joins some words, such as "decisionmaking", that the document writes with a hyphen elsewhere.
    hyphenated = {word.replace("-", ""): word for word in words if word.count("-") == 1 and words[word] > words[word.replace("-", "")] > 0}

    def restore(match):
        word = match[0]
        cut = hyphenated.get(word.lower(), "").find("-")
        return f"{word[:cut]}-{word[cut:]}" if cut > 0 else word

    result = []
    for page in pages:
        text = split.sub(mend, "\n".join(page)).replace("\n", " ")
        text = re.sub(r"[^\W\d_]+", restore, text)
        result.append(re.sub(r"(\s*•\s*)+", " • ", text).strip(" •"))
    return result


# Mistakes checked by eye: "AI" typed with a small L in the PDF, lost superscripts and lost hyphens.
SLIPS = {
    "English": [(r"\bAl\b", "AI"), (r"\b1021(?= FLOPS)", "10²¹"), (r"\b1025(?= FLOPS)", "10²⁵")],
    "French": [(r"\b([Ss])ous(?=représent|région|secteur)", r"\1ous-")],
}


def clean(pages, languages=""):
    pages = join_lines(without_headers([lines_of(page) for page in pages]))
    for language, slips in SLIPS.items():
        for wrong, right in slips if language in languages else []:
            pages = [re.sub(wrong, right, page) for page in pages]
    return pages


def build(text, folder):
    """Writes the pages of one policy, and returns its record with fresh counts."""
    pdf = pathlib.Path(folder) / f"{text['id']}.pdf"
    if not pdf.exists():
        print(f"{text['id']}: no PDF, kept as it was")
        return text
    pages = clean(read_pages(pdf, text["language"]), text["language"])
    (DATA / "text" / f"{text['id']}.json").write_text(json.dumps(pages, ensure_ascii=False, indent=0), "utf-8")
    counts = {"pages": len(pages), "words": sum(len(page.split()) for page in pages)}
    print(f"{text['id']}: {counts['pages']} pages, {counts['words']:,} words")
    return {**text, **counts, "sha256": hashlib.sha256(pdf.read_bytes()).hexdigest()}


def main(folder):
    index = DATA / "texts.json"
    texts = json.loads(index.read_text("utf-8"))
    (DATA / "text").mkdir(exist_ok=True)
    with concurrent.futures.ProcessPoolExecutor() as pool:
        texts = list(pool.map(build, texts, [folder] * len(texts)))
    index.write_text(json.dumps(texts, ensure_ascii=False, indent=1) + "\n", "utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
