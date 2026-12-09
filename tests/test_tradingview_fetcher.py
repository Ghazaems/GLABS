import unittest
from unittest import mock

import pandas as pd
import requests

from data import tradingview_fetcher as tv


def candle_body(days=40, start="2026-10-01", close=9000.0):
    start_at = pd.Timestamp(start, tz="Asia/Jakarta")
    history = []

    for offset in range(days):
        timestamp = int(
            (start_at + pd.Timedelta(days=offset)).timestamp()
        )
        history.append(
            {
                "time": timestamp,
                "open": close,
                "max": close + 50,
                "min": close - 50,
                "close": close + 10,
                "volume": 1_000_000 + offset,
            }
        )

    return {
        "success": True,
        "data": {"history": history},
        "msg": "Success",
    }


class SymbolMappingTests(unittest.TestCase):
    def test_stock_and_index_mapping(self):
        self.assertEqual(tv.to_tradingview_symbol("bbca"), "IDX:BBCA")
        self.assertEqual(tv.to_tradingview_symbol("BBRI.JK"), "IDX:BBRI")
        self.assertEqual(
            tv.to_tradingview_symbol("^JKSE"),
            "IDX:COMPOSITE",
        )
        self.assertEqual(
            tv.to_tradingview_symbol("^JKLQ45"),
            "IDX:LQ45",
        )
        self.assertEqual(
            tv.to_tradingview_symbol("NASDAQ:AAPL"),
            "NASDAQ:AAPL",
        )

    def test_period_mapping_is_bounded(self):
        self.assertEqual(tv.period_to_range("1y"), 260)
        self.assertEqual(tv.period_to_range("6mo"), 132)
        self.assertEqual(tv.period_to_range("10y"), 2600)
        self.assertEqual(tv.period_to_range("30y"), tv.MAX_RANGE)
        self.assertEqual(tv.period_to_range(""), 260)


class ParsingTests(unittest.TestCase):
    def test_history_is_sorted_and_named(self):
        frame = tv._candles_from_history(
            candle_body()["data"]["history"],
            symbol="IDX:BBCA",
        )

        self.assertIsNotNone(frame)
        self.assertEqual(
            list(frame.columns),
            ["Open", "High", "Low", "Close", "Volume"],
        )
        self.assertTrue(frame.index.is_monotonic_increasing)
        self.assertEqual(
            frame.index[-1].strftime("%Y-%m-%d"),
            "2026-11-09",
        )

    def test_malformed_history_fails_closed(self):
        self.assertIsNone(
            tv._candles_from_history(
                [{"time": 1, "open": 1}],
                symbol="IDX:BBCA",
            )
        )
        self.assertIsNone(
            tv._candles_from_history(
                "not-a-list",
                symbol="IDX:BBCA",
            )
        )


class FetchTests(unittest.TestCase):
    def tearDown(self):
        tv._session = requests.Session()

    def test_missing_key_raises_without_leaking(self):
        with mock.patch.dict(
            "os.environ",
            {"TRADINGVIEW_API_KEY": ""},
            clear=False,
        ):
            with self.assertRaises(tv.TradingViewError):
                tv._headers()

    def test_fetch_daily_uses_japanese_dividend_adjusted_request(self):
        captured = {}

        def fake_request(method, path, **kwargs):
            captured["method"] = method
            captured["path"] = path
            captured["params"] = kwargs.get("params")
            return candle_body()

        with mock.patch.object(tv, "_request", fake_request):
            frame = tv.fetch_daily("BBCA", "1y")

        self.assertIsNotNone(frame)
        self.assertEqual(captured["method"], "GET")
        self.assertEqual(captured["path"], "/api/price/IDX:BBCA")
        self.assertEqual(captured["params"]["timeframe"], "D")
        self.assertEqual(captured["params"]["type"], "Japanese")
        self.assertEqual(
            captured["params"]["adjustment"],
            "dividends",
        )

    def test_batch_falls_back_to_individual_when_batch_fails(self):
        calls = {"batch": 0, "daily": 0}

        def fake_request(method, path, **kwargs):
            if path == "/api/price/batch":
                calls["batch"] += 1
                raise tv.TradingViewError("batch unavailable")
            calls["daily"] += 1
            return candle_body()

        with mock.patch.object(tv, "_request", fake_request):
            result = tv.fetch_batch(
                ["BBCA", "BBRI"],
                "1y",
                chunk_size=10,
            )

        self.assertEqual(set(result), {"BBCA", "BBRI"})
        self.assertEqual(calls["batch"], 1)
        self.assertEqual(calls["daily"], 2)


if __name__ == "__main__":
    unittest.main()
