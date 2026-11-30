import unittest

from automation.provider_freshness import last_session, probe_once, wait_for_session


class FakeDate:
    def __init__(self, value):
        self.value = value

    def strftime(self, _format):
        return self.value


class FakeFrame:
    def __init__(self, value):
        self.empty = value is None
        self.index = [FakeDate(value)] if value is not None else []


def frames(**dates):
    def fetch(ticker):
        return FakeFrame(dates.get(ticker))

    return fetch


class ProviderProbeTests(unittest.TestCase):
    def test_last_session_handles_missing_and_empty(self):
        self.assertIsNone(last_session(None))
        self.assertIsNone(last_session(FakeFrame(None)))
        self.assertEqual(last_session(FakeFrame("2026-11-20")), "2026-11-20")

    def test_ready_only_when_every_probe_has_the_session(self):
        session = "2026-11-20"
        default = {
            "BBCA": session,
            "BBRI": session,
            "BMRI": session,
            "TLKM": session,
            "ASII": session,
        }
        ready = probe_once(session, fetch=frames(**default))
        self.assertTrue(ready["ready"])
        self.assertEqual(ready["lagging"], [])

        lagging = dict(default, TLKM="2026-11-19", ASII=None)
        result = probe_once(session, fetch=frames(**lagging))
        self.assertFalse(result["ready"])
        self.assertEqual(result["lagging"], ["ASII", "TLKM"])

    def test_wait_is_bounded_and_stops_when_ready(self):
        calls = []

        def fetch(ticker):
            calls.append(ticker)
            return FakeFrame("2026-11-18")

        sleeps = []
        result = wait_for_session(
            "2026-11-20", minutes=0, fetch=fetch, sleep=sleeps.append
        )
        self.assertFalse(result["ready"])
        self.assertEqual(sleeps, [])

        def ready(ticker):
            calls.append(ticker)
            return FakeFrame("2026-11-20")

        result = wait_for_session(
            "2026-11-20", minutes=5, fetch=ready, sleep=sleeps.append
        )
        self.assertTrue(result["ready"])


if __name__ == "__main__":
    unittest.main()
