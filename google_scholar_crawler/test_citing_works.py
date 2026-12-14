import unittest
from unittest.mock import Mock

from citing_works import enrich


def profile(n=2):
    return {"scholar_id": "X", "publications": {"X:1": {"num_citations": n, "cites_id": ["123"]}}}


def page(offset, title):
    return {
        "search_metadata": {"status": "Success"}, "search_parameters": {"cites": "123", "start": offset},
        "organic_results": [{"title": title, "link": "https://arxiv.org/pdf/2601.12345v2.pdf"}],
        "serpapi_pagination": {"next": "never follow this URL"},
    }


class CitingWorksTest(unittest.TestCase):
    def test_budget_resume_and_unchanged_cache(self):
        first = profile()
        get = Mock(side_effect=[{"plan_searches_left": 71}, page(0, "A")])
        enrich(first, {}, get)
        self.assertEqual(first["publications"]["X:1"]["citingWorks"]["offset"], 1)
        second = profile()
        get = Mock(side_effect=[{"plan_searches_left": 80}, page(1, "B")])
        enrich(second, first, get)
        self.assertEqual(get.call_args.args[1]["start"], 1)
        works = second["publications"]["X:1"]["citingWorks"]["works"]
        self.assertEqual([w["title"] for w in works], ["A", "B"])
        self.assertEqual(works[0]["arxiv"], "2601.12345")
        third = profile()
        get = Mock()
        enrich(third, second, get)
        get.assert_not_called()
        self.assertEqual(third, second)

    def test_reserve_and_validation(self):
        for account in [{"plan_searches_left": 69}, {}, {"plan_searches_left": True}]:
            get = Mock(return_value=account)
            enrich(profile(), {}, get)
            self.assertEqual(get.call_count, 1)
        with self.assertRaises(ValueError):
            enrich(profile(), {}, Mock(side_effect=[{"plan_searches_left": 100}, page(2, "wrong page")]))
