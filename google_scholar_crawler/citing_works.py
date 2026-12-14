"""Collect public citing works separately from the authoritative profile count."""

import json
import re
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode

# Reserve a full 31-day month of twice-daily profile lookups plus retries.
RESERVE = 70
PAGE_SIZE = 20


def work_from_result(result):
    title = result["title"].strip()
    if not title:
        raise ValueError("Missing citing title")
    work = {"title": title}
    links = [result.get("link", "")] + [row.get("link", "") for row in result.get("resources", [])]
    for link in links:
        arxiv = re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{4}\.\d{4,5})", link or "", re.I)
        if arxiv:
            work["arxiv"] = arxiv[1]
        doi = re.search(r"doi\.org/(10\.\d{4,9}/[^?#\s]+)", link or "", re.I)
        if doi:
            work["doi"] = doi[1].lower()
    return work


def search_budget(get, first_run):
    account = get("https://serpapi.com/account.json", {})
    left = account.get("plan_searches_left")
    if type(left) is not int:
        return 0
    return max(0, min(left - RESERVE, 16 if first_run else 5))


def enrich(author, previous, get):
    """Reuse unchanged lists and resume pagination. Never publish raw search responses."""
    clock = time.monotonic()
    now = datetime.now(timezone.utc)
    old_rows = previous.get("publications", {}) if previous.get("scholar_id") == author["scholar_id"] else {}
    queue = []
    for key, paper in author["publications"].items():
        ids = paper.get("cites_id") or []
        expected = paper["num_citations"]
        if not expected or not ids or not all(str(item).isdigit() for item in ids):
            continue
        old = old_rows.get(key, {})
        state = old.get("citingWorks")
        if state and old.get("cites_id") == ids and old.get("num_citations") == expected:
            paper["citingWorks"] = state
            if "offset" not in state:
                if datetime.fromisoformat(state["checked"]) > now - timedelta(days=14):
                    continue
        queue.append(paper)
    if not queue or not get:
        return
    # Unfinished pages take priority over periodic reconciliation.
    queue.sort(key=lambda p: "citingWorks" in p and "offset" not in p["citingWorks"])
    budget = search_budget(get, not any(p.get("citingWorks") for p in old_rows.values()))
    calls = 0
    for paper in queue:
        cluster = ",".join(paper["cites_id"])
        state = paper.get("citingWorks", {})
        offset = state.get("offset", 0)
        works = list(state["works"]) if offset else []
        while calls < budget and time.monotonic() - clock < 240:
            calls += 1
            payload = get("https://serpapi.com/search.json", {
                "engine": "google_scholar", "cites": cluster, "start": offset,
                "num": PAGE_SIZE, "hl": "en",
            })
            params = payload.get("search_parameters", {})
            if (payload.get("search_metadata", {}).get("status") != "Success"
                    or str(params.get("cites")) != cluster or int(params.get("start", 0)) != offset):
                raise ValueError("Unverified cited-by response")
            rows = payload["organic_results"]
            if not rows:
                break
            works.extend(work_from_result(row) for row in rows)
            offset += len(rows)
            state = {"works": works, "checked": now.isoformat(timespec="seconds")}
            more = payload.get("serpapi_pagination", {}).get("next") or payload.get("pagination", {}).get("next")
            if more and offset < paper["num_citations"]:
                state["offset"] = offset
            paper["citingWorks"] = state
            if "offset" not in state:
                break
    print(f"Additional cited-by searches: {calls} (limit {budget}).")


def add_citing_works(author, key, fetch_page):
    path = Path("previous/gs_data.json")
    previous = json.loads(path.read_text()) if path.exists() else {}

    def get(url, params):
        query = urlencode({**params, "api_key": key.strip()})
        return json.loads(fetch_page(f"{url}?{query}", 20, accept="application/json"))

    enrich(author, previous, get if key and key.strip() else None)
