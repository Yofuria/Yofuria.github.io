"""Refresh the crawlable publication lists served by GitHub Pages."""
import json
import re
from html import escape
from itertools import groupby
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def paper_list(papers, prefix="", *, summaries=False):
    rows = []
    for paper in papers:
        links = []
        title = escape(paper.get("displayTitle") or paper["title"])
        for tag in paper.get("tags", []):
            href = tag.get("link")
            if not href or href == "#":
                continue
            relative = not urlsplit(href).scheme and not href.startswith(("/", "#", "../"))
            url = escape(prefix + href if relative else href, quote=True)
            name = escape(tag["text"])
            if name == "Paper":
                title = f'<a class="pub-title-text" href="{url}">{title}</a>'
                if href.startswith("https://arxiv.org/abs/"):
                    name = "arXiv"
            links.append(f'<a class="pub-link-btn" href="{url}">{name}</a>')
        venue = escape(paper.get("venueFullName") or paper["venue"])
        if paper.get("venueShortName"):
            venue += " · " + escape(paper["venueShortName"])
        summary = (f'  <p class="pub-summary">{escape(paper["summary"])}</p>\n'
                   if summaries and paper.get("summary") else "")
        rows.append(
            '<li class="pub-list-item">\n'
            f'  <div class="pub-line-1">{title}</div>\n'
            f'  <div class="pub-line-2">{paper["authors"]}</div>\n'
            f'  <div class="pub-line-3">{venue}</div>\n'
            f'{summary}  <div class="pub-line-4">{" ".join(links)}</div>\n'
            '</li>'
        )
    return '<ul class="pub-list-ul">\n' + '\n'.join(rows) + '\n</ul>'


def update(page, sections):
    text = page.read_text()
    for section, content in sections.items():
        pattern = rf'(<!-- begin {section} -->).*?(<!-- end {section} -->)'
        text, count = re.subn(pattern, lambda m: f'{m[1]}\n{content}\n{m[2]}', text, flags=re.S)
        if count != 1:
            raise ValueError(f"Expected one {section} block in {page}")
    page.write_text(text)


def year_of(paper):
    match = re.match(r"\d+", str(paper.get("year", "")).strip())
    if match:
        return int(match[0])
    return 0 if paper["type"] == "accepted" else 9999


if __name__ == "__main__":
    papers = json.loads((ROOT / "data/publications.json").read_text())
    papers.sort(key=lambda p: (-year_of(p), p["type"] != "accepted",
                               p.get("featuredOrder", float("inf")), p["title"].casefold()))
    update(ROOT / "index.html", {
        "publications": paper_list([p for p in papers if p["type"] == "accepted"]),
        "preprints": paper_list([p for p in papers if p["type"] != "accepted"]),
    })
    groups = []
    for year, entries in groupby(papers, key=lambda p: p.get("year") or "Preprints / Under Review"):
        groups.append(f'<div class="pub-year-group"><h2 class="pub-year-header">{escape(str(year))}</h2>\n'
                      + paper_list(entries, "../", summaries=True) + '\n</div>')
    update(ROOT / "pages/all-publications.html", {"publications": "\n".join(groups)})
