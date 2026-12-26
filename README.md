# Xiaobo Wang's personal website

[Homepage](https://xiaobowang.com/) · [All publications](https://xiaobowang.com/pages/all-publications.html) · [All news](https://xiaobowang.com/pages/all-news.html) · [Beneath the Surface](https://xiaobowang.com/projects/beneath-the-surface/)

A static academic website with a single-column layout, built with HTML, CSS, JavaScript, and JSON. GitHub Pages publishes the root of the `main` branch. [中文维护说明](docs/README-zh.md).

## Updating content

| File | Purpose |
| --- | --- |
| `index.html` | Biography, research interests and directions, projects, education, experience, academic service, and contact details |
| `data/publications.json` | Publication titles, authors, venues, years, first-author flags, and resource links |
| `data/news.json` | News in newest-first order; the homepage shows the first three items and the news archive shows every item |
| `pages/all-publications.html` | Full publication list and filters; entries are generated from the publication JSON |
| `pages/all-news.html` | Full news archive; entries are generated from the news JSON |
| `projects/beneath-the-surface/index.html` | Beneath the Surface project page, figures, results, links, and BibTeX |
| `homepage.css` | Shared layout and styling for all four pages |
| `script.js` | Shared JSON loading, publication filters, links, and current year |
| `assets/`, `images/` | Profile image, institution logos, publication assets, and favicons |

Keep publication and news content in the JSON files so that the homepage and archives stay in sync. After editing publications, run `python3 scripts/render_publication_index.py` and commit the regenerated homepage and archive. This makes the titles, links, and archive summaries readable before JavaScript runs. Keep news in newest-first order. When a shared stylesheet or script changes, update its version in every HTML file that loads it.

## Preview locally

No build step or Jekyll installation is needed. From the repository directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8000/). Check the homepage, both archives, and the Beneath the Surface page at desktop and mobile widths. Publication filters and return links should work, and images should load.

## Publish

Commit the changed files and push to `main`. GitHub Pages deploys automatically. Verify that the latest **pages build and deployment** run succeeds and that the corresponding pages display the update.

## Citation crawler

`.github/workflows/google_scholar_crawler.yaml` runs twice daily at 03:00 and 15:00 UTC (11:00 and 23:00 China time), one hour before the metrics updates, and can also be run manually. It writes citation JSON to the `google-scholar-stats` branch. Configure `GOOGLE_SCHOLAR_ID` and `SERPAPI_KEY` in this repository's Actions secrets. The crawler first reads the structured [SerpApi Google Scholar Author API](https://serpapi.com/google-scholar-author-api), bypasses its cache, and records the API search timestamp. Temporary network/API failures are retried once. If SerpApi is unavailable, it tries the public profile directly, then ScraperAPI if `SCRAPERAPI_KEY` is configured. Responses must match the author ID and contain a valid citation total before publication; a failed crawl leaves the last published snapshot and timestamp available. Tests run before each crawl. GitHub may delay scheduled runs beyond their configured time.

## Profile metrics

The small labels under the profile links share their data with the [GitHub profile](https://github.com/Yofuria/Yofuria). The profile repository generates `metrics/stats.json` and light/dark SVG badges twice daily at 00:00 and 12:00 China time (16:00 and 04:00 UTC). On every update it compares the existing Google Scholar cache with the Semantic Scholar author API and displays the larger count as **Scholar citations**. The label links to the corresponding Scholar profile; ties prefer Google Scholar. Each visit, reload, or return via browser history makes a fresh request for the shared JSON. Each badge appears only after that request returns valid data for it.

**Project stars** is the sum across the listed open-source projects, including organization repositories. Repositories are deduplicated by their stable GitHub ID. Clicking the label opens the [GitHub profile](https://github.com/Yofuria). The [scope and per-project counts](https://github.com/Yofuria/Yofuria/blob/main/metrics/README.md) remain available for maintenance; edit `metrics/config.json` in the profile repository when adding or removing projects. A failed source retains its last successful value and timestamp.

## Template acknowledgments

The site retains a credit to [AcaNova-X](https://github.com/yihangtao/AcaNova-X). Original AcadHomepage acknowledgments:

- AcadHomepage incorporates Font Awesome, which is distributed under the terms of the SIL OFL 1.1 and MIT License.
- AcadHomepage is influenced by the github repo [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes), which is distributed under the MIT License.
- AcadHomepage is influenced by the github repo [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io), which is distributed under the MIT License.
