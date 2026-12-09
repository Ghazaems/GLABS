"""Choose a complete daily history from one provider per ticker."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import time

import pandas as pd

from data.purbaya_activity import PROVIDER, fetch_stock, validate_frame
from data.yfinance_fetcher import fetch_batch

MINIMUM_PRIMARY_ROWS = 120


def fetch_screening_prices(tickers, session, *, budget_seconds=720):
    """Try Purbaya for the completed session, then batch missing names via Yahoo."""
    tickers = list(tickers)
    deadline = time.monotonic() + budget_seconds
    cutoff = pd.Timestamp(session)
    start = cutoff - pd.DateOffset(years=1)
    errors = Counter()

    def fetch_primary(ticker):
        try:
            frame = fetch_stock(ticker, session, deadline=deadline)
            frame = validate_frame(frame.loc[frame.index >= start], session)
            if len(frame) < MINIMUM_PRIMARY_ROWS:
                return None, "insufficient_history"
            return frame, None
        except ValueError as error:
            return None, str(error)

    prices = {}
    sources = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        for ticker, (frame, error) in zip(tickers, pool.map(fetch_primary, tickers)):
            if frame is None:
                errors[error] += 1
                continue
            prices[ticker] = frame
            sources[ticker] = PROVIDER

    pending = [ticker for ticker in tickers if ticker not in prices]
    if pending:
        report = json.dumps({
            "session": session,
            "purbaya_ok": len(prices),
            "fallback_requested": len(pending),
            "reasons": dict(errors),
        })
        print("GLABS_PURBAYA_FALLBACK " + report, flush=True)
        report_path = os.environ.get("GLABS_FALLBACK_REPORT")
        if report_path:
            Path(report_path).write_text(report, encoding="utf-8")
        summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
        if summary_path:
            with open(summary_path, "a", encoding="utf-8") as summary:
                summary.write(f"### Purbaya fallback · {session}\n"
                              f"Purbaya tersedia untuk {len(prices)}/{len(tickers)} ticker. "
                              f"Yahoo Finance dicoba untuk {len(pending)} ticker.\n\n")
        for ticker, frame in fetch_batch(pending, period="1y").items():
            frame = frame.loc[frame.index.strftime("%Y-%m-%d") <= session]
            if not frame.empty:
                prices[ticker] = frame
                sources[ticker] = "Yahoo Finance"
    print(f"Screening price sources: {dict(Counter(sources.values()))}; Purbaya failures: {dict(errors)}")
    return prices, sources
