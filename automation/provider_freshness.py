"""Cheap provider probe: has the expected completed session been published?

The screening workflow uses this before the expensive full fetch. When the
upstream provider still serves the previous session, the run exits successfully
without publishing anything, so a single lagging attempt never blocks later
recovery and never counts as a false failure.

This module never writes market data and never fakes a session date.
"""
from __future__ import annotations

import json
import os
import time

# Liquid names that always trade; if these have the session, the universe does.
PROBE_TICKERS = ("BBCA", "BBRI", "BMRI", "TLKM", "ASII")


def last_session(frame):
    if frame is None or getattr(frame, "empty", True):
        return None
    try:
        return frame.index[-1].strftime("%Y-%m-%d")
    except (AttributeError, IndexError):
        return None


def probe_once(session, fetch=None):
    """Return readiness for ``session`` without modifying any published file."""
    if fetch is None:
        from data.purbaya_activity import fetch_stock
        from data.screening_prices import MINIMUM_PRIMARY_ROWS
        from data.yfinance_fetcher import fetch_daily

        deadline = time.monotonic() + 45

        def fetch(ticker):
            try:
                frame = fetch_stock(ticker, session, deadline=deadline)
                if len(frame) >= MINIMUM_PRIMARY_ROWS:
                    return frame
            except ValueError:
                pass
            # clean_price_frame requires more than 30 rows, so one month is
            # too short for a reliable probe.
            return fetch_daily(ticker, period="3mo")

    observed = {}
    for ticker in PROBE_TICKERS:
        try:
            observed[ticker] = last_session(fetch(ticker))
        except Exception:
            observed[ticker] = None
    lagging = sorted(
        ticker
        for ticker, found in observed.items()
        if not found or found < session
    )
    return {
        "session": session,
        "ready": not lagging,
        "observed": observed,
        "lagging": lagging,
    }


def wait_for_session(session, minutes=0, fetch=None, sleep=time.sleep):
    """Probe once, then poll for at most ``minutes``; always bounded."""
    deadline = time.monotonic() + max(0.0, float(minutes)) * 60.0
    while True:
        result = probe_once(session, fetch=fetch)
        remaining = deadline - time.monotonic()
        if result["ready"] or remaining <= 0:
            return result
        sleep(min(180.0, max(15.0, remaining)))


def main():
    session = os.environ.get("EXPECTED_SESSION_DATE", "").strip()
    if not session:
        raise SystemExit("EXPECTED_SESSION_DATE is required")
    minutes = os.environ.get("PROVIDER_WAIT_MINUTES", "0")
    result = wait_for_session(session, minutes=minutes)

    output = os.environ.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a", encoding="utf-8") as handle:
            handle.write(f"ready={'true' if result['ready'] else 'false'}\n")
            handle.write(f"session={result['session']}\n")
            handle.write(f"lagging={','.join(result['lagging'])}\n")

    print(json.dumps(result))
    if not result["ready"]:
        # Not an error: the next scheduled/recovery slot retries the probe.
        print(
            "Provider has not published session "
            f"{session} yet (lagging: {', '.join(result['lagging'])}); "
            "retaining the previous publication."
        )


if __name__ == "__main__":
    main()
