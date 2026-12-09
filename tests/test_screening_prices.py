import unittest
from unittest.mock import patch

import pandas as pd

from data.screening_prices import fetch_screening_prices


class ScreeningPriceTests(unittest.TestCase):
    def test_uses_valid_purbaya_and_only_downloads_fallback_tickers_from_yahoo(self):
        session = "2026-12-04"
        frame = pd.DataFrame(
            {"Open": 100.0, "High": 104.0, "Low": 98.0, "Close": 102.0, "Volume": 5000},
            index=pd.bdate_range(end=session, periods=160),
        )

        def primary(ticker, session, *, deadline):
            if ticker == "BBCA":
                return frame
            if ticker == "BBRI":
                return frame.tail(80)
            if ticker == "BMRI":
                return frame.iloc[:-1]
            raise ValueError("provider_temporarily_unavailable")

        next_session = frame.shift(freq="B").iloc[[-1]]
        yahoo = pd.concat([frame.assign(Close=101.0), next_session])
        with patch("data.screening_prices.fetch_stock", side_effect=primary), patch(
            "data.screening_prices.fetch_batch", return_value={"BBRI": yahoo, "BMRI": yahoo}
        ) as fallback:
            prices, sources = fetch_screening_prices(
                ["BBCA", "BBRI", "BMRI", "TLKM"], session
            )
        fallback.assert_called_once_with(["BBRI", "BMRI", "TLKM"], period="1y")
        self.assertEqual(sources, {
            "BBCA": "purbayasadewa.id", "BBRI": "Yahoo Finance", "BMRI": "Yahoo Finance",
        })
        self.assertEqual(prices["BBCA"].Close.iloc[-1], 102)
        self.assertEqual(prices["BBRI"].Close.iloc[-1], 101)
        self.assertEqual(prices["BBRI"].index[-1], pd.Timestamp(session))
