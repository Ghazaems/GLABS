"""Adapter data OHLCV IDX melalui TradingView Data API.

Provider yang didukung adalah API pihak ketiga ``tradingviewapi.com``
(``https://api.tradingviewapi.com``), bukan API resmi TradingView.
Kredensial dibaca hanya dari environment dan tidak pernah ditulis ke
log, file, atau commit.

Environment:
    TRADINGVIEW_API_KEY
        API key dari Console (mode ``direct``).
    TRADINGVIEW_API_MODE
        ``direct`` (default) atau ``rapidapi``.
    TRADINGVIEW_RAPIDAPI_HOST
        Host RapidAPI; default ``tradingview-data1.p.rapidapi.com``.
    TRADINGVIEW_API_BASE_URL
        Override base URL untuk pengujian.
    TRADINGVIEW_SYMBOL_PREFIX
        Prefix exchange; default ``IDX``.
"""

from __future__ import annotations

import os
import time
from typing import Any

import pandas as pd
import requests

from data.yfinance_fetcher import clean_price_frame

DEFAULT_BASE_URL = "https://api.tradingviewapi.com"
DEFAULT_RAPIDAPI_HOST = "tradingview-data1.p.rapidapi.com"
DEFAULT_EXCHANGE_PREFIX = "IDX"
DEFAULT_PERIOD_RANGE = 260
MAX_RANGE = 5000
REQUEST_TIMEOUT = 30
MAX_ATTEMPTS = 3
BATCH_SIZE = 10
# Plan direct/rapidapi dibatasi 5 request/detik. Beri jarak aman.
MIN_INTERVAL_SECONDS = 0.23

INDEX_SYMBOLS = {
    "^JKSE": "COMPOSITE",
    "^JKLQ45": "LQ45",
    "JKSE": "COMPOSITE",
    "JKLQ45": "LQ45",
}

_session = requests.Session()
_last_request_at = 0.0


class TradingViewError(RuntimeError):
    """Kesalahan yang aman ditampilkan tanpa membocorkan kredensial."""


def api_mode() -> str:
    return os.environ.get(
        "TRADINGVIEW_API_MODE",
        "direct",
    ).strip().lower()


def api_key() -> str:
    return (
        os.environ.get("TRADINGVIEW_API_KEY")
        or os.environ.get("TRADINGVIEW_RAPIDAPI_KEY")
        or ""
    ).strip()


def is_configured() -> bool:
    return bool(api_key())


def to_tradingview_symbol(ticker: str) -> str:
    """Map kode internal (BBRI, ^JKSE) ke simbol TradingView."""
    raw = str(ticker).strip().upper()

    if not raw:
        raise ValueError("Ticker tidak boleh kosong.")

    if ":" in raw:
        return raw

    if raw in INDEX_SYMBOLS:
        raw = INDEX_SYMBOLS[raw]

    if raw.endswith(".JK"):
        raw = raw[:-3]

    prefix = os.environ.get(
        "TRADINGVIEW_SYMBOL_PREFIX",
        DEFAULT_EXCHANGE_PREFIX,
    ).strip().upper()

    return f"{prefix}:{raw}"


def period_to_range(period: str) -> int:
    """Ubah period yfinance (1y/2y/6mo) menjadi jumlah candle harian."""
    text = str(period).strip().lower()

    if not text:
        return DEFAULT_PERIOD_RANGE

    try:
        if text.endswith("mo"):
            months = int(float(text[:-2]))
            return max(30, min(MAX_RANGE, months * 22))

        if text.endswith("y"):
            years = int(float(text[:-1]))
            return max(30, min(MAX_RANGE, years * 260))

        if text.endswith("d"):
            days = int(float(text[:-1]))
            return max(30, min(MAX_RANGE, days))

        return max(30, min(MAX_RANGE, int(float(text))))
    except ValueError:
        return DEFAULT_PERIOD_RANGE


def _headers() -> dict[str, str]:
    key = api_key()

    if not key:
        raise TradingViewError(
            "TRADINGVIEW_API_KEY belum diset."
        )

    if api_mode() == "rapidapi":
        host = os.environ.get(
            "TRADINGVIEW_RAPIDAPI_HOST",
            DEFAULT_RAPIDAPI_HOST,
        ).strip()

        return {
            "X-RapidAPI-Key": key,
            "X-RapidAPI-Host": host,
            "Accept": "application/json",
        }

    return {
        "Authorization": f"Bearer {key}",
        "Accept": "application/json",
    }


def _base_url() -> str:
    if api_mode() == "rapidapi":
        host = os.environ.get(
            "TRADINGVIEW_RAPIDAPI_HOST",
            DEFAULT_RAPIDAPI_HOST,
        ).strip()
        return f"https://{host}"

    return os.environ.get(
        "TRADINGVIEW_API_BASE_URL",
        DEFAULT_BASE_URL,
    ).rstrip("/")


def _throttle() -> None:
    global _last_request_at

    elapsed = time.monotonic() - _last_request_at

    if elapsed < MIN_INTERVAL_SECONDS:
        time.sleep(MIN_INTERVAL_SECONDS - elapsed)

    _last_request_at = time.monotonic()


def _request(
    method: str,
    path: str,
    *,
    params: dict[str, Any] | None = None,
    payload: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Kirim request dengan retry terbatas; error tidak memuat API key."""
    url = f"{_base_url()}{path}"
    last_error = ""

    for attempt in range(1, MAX_ATTEMPTS + 1):
        _throttle()

        try:
            response = _session.request(
                method,
                url,
                headers=_headers(),
                params=params,
                json=payload,
                timeout=REQUEST_TIMEOUT,
            )
        except requests.RequestException as error:
            last_error = type(error).__name__
        else:
            if response.status_code == 200:
                try:
                    body = response.json()
                except ValueError:
                    last_error = "respons bukan JSON"
                else:
                    if body.get("success") is False:
                        last_error = str(
                            body.get("error", {}).get("code")
                            or body.get("msg")
                            or "provider error"
                        )
                    else:
                        return body
            elif response.status_code in (401, 403):
                raise TradingViewError(
                    f"Autentikasi ditolak (HTTP {response.status_code}). "
                    "Periksa TRADINGVIEW_API_KEY / mode."
                )
            elif response.status_code == 429:
                last_error = "rate limit (HTTP 429)"
            elif response.status_code >= 500:
                last_error = f"server error (HTTP {response.status_code})"
            else:
                last_error = f"HTTP {response.status_code}"

        if attempt < MAX_ATTEMPTS:
            time.sleep(1.5 * attempt)

    raise TradingViewError(
        f"Permintaan TradingView gagal setelah "
        f"{MAX_ATTEMPTS} percobaan: {last_error}"
    )


def _candles_from_history(
    history: Any,
    *,
    symbol: str,
) -> pd.DataFrame | None:
    if not isinstance(history, list) or not history:
        return None

    rows: list[dict[str, Any]] = []
    timestamps: list[int] = []

    for bar in history:
        if not isinstance(bar, dict):
            return None

        try:
            timestamps.append(int(bar["time"]))
            rows.append(
                {
                    "Open": bar["open"],
                    "High": bar["max"],
                    "Low": bar["min"],
                    "Close": bar["close"],
                    "Volume": bar["volume"],
                }
            )
        except (KeyError, TypeError, ValueError):
            return None

    index = pd.to_datetime(
        timestamps,
        unit="s",
        utc=True,
    ).tz_convert("Asia/Jakarta").tz_localize(None).normalize()

    frame = pd.DataFrame(rows, index=index)

    print(
        f"[tradingview] {symbol}: "
        f"{len(frame)} candle diterima."
    )

    return clean_price_frame(frame)


def fetch_daily(
    ticker: str,
    period: str = "1y",
) -> pd.DataFrame | None:
    """Ambil OHLCV harian satu ticker; None bila tidak valid."""
    symbol = to_tradingview_symbol(ticker)
    body = _request(
        "GET",
        f"/api/price/{symbol}",
        params={
            "timeframe": "D",
            "range": period_to_range(period),
            "type": "Japanese",
            "adjustment": "dividends",
        },
    )

    data = body.get("data") or {}
    return _candles_from_history(
        data.get("history"),
        symbol=symbol,
    )


def _parse_batch_item(
    item: dict[str, Any],
    *,
    requested_symbol: str,
) -> pd.DataFrame | None:
    if not item.get("success", True):
        return None

    data = item.get("data") or item
    return _candles_from_history(
        data.get("history"),
        symbol=requested_symbol,
    )


def fetch_batch(
    tickers: list[str],
    period: str = "1y",
    chunk_size: int = BATCH_SIZE,
    retry_failed_individually: bool = True,
) -> dict[str, pd.DataFrame]:
    """Ambil banyak ticker via endpoint batch, fallback individual."""
    normalized = list(
        dict.fromkeys(
            str(ticker).strip().upper()
            for ticker in tickers
            if str(ticker).strip()
        )
    )

    if not normalized:
        return {}

    if chunk_size <= 0:
        raise ValueError("chunk_size harus lebih besar dari nol.")

    result: dict[str, pd.DataFrame] = {}
    candle_count = period_to_range(period)
    chunks = [
        normalized[index:index + chunk_size]
        for index in range(0, len(normalized), chunk_size)
    ]

    print(
        f"[tradingview] Mengambil {len(normalized)} ticker "
        f"dalam {len(chunks)} batch."
    )

    for chunk_number, chunk in enumerate(chunks, start=1):
        symbols = {
            ticker: to_tradingview_symbol(ticker)
            for ticker in chunk
        }

        payload = {
            "requests": [
                {
                    "symbol": symbol,
                    "timeframe": "D",
                    "range": candle_count,
                    "type": "Japanese",
                    "adjustment": "dividends",
                }
                for symbol in symbols.values()
            ]
        }

        try:
            body = _request(
                "POST",
                "/api/price/batch",
                payload=payload,
            )
        except TradingViewError as error:
            print(
                f"[tradingview] Batch {chunk_number} gagal "
                f"({error}); fallback individual."
            )
        else:
            items = (
                (body.get("data") or {}).get("data")
                or []
            )

            by_symbol = {
                str(item.get("symbol", "")).upper(): item
                for item in items
                if isinstance(item, dict)
            }

            for ticker, symbol in symbols.items():
                frame = _parse_batch_item(
                    by_symbol.get(symbol.upper(), {}),
                    requested_symbol=symbol,
                )

                if frame is not None:
                    result[ticker] = frame

        success = sum(1 for ticker in chunk if ticker in result)

        print(
            f"[tradingview] Batch {chunk_number}/{len(chunks)}: "
            f"{success}/{len(chunk)} berhasil."
        )

    failed = [
        ticker
        for ticker in normalized
        if ticker not in result
    ]

    if retry_failed_individually and failed:
        print(
            f"[tradingview] Retry individual: "
            f"{len(failed)} ticker."
        )

        for ticker in failed:
            try:
                frame = fetch_daily(ticker, period)
            except TradingViewError as error:
                print(f"[tradingview] {ticker} gagal: {error}")
                continue

            if frame is not None:
                result[ticker] = frame

    print(
        f"[tradingview] Selesai: {len(result)}/{len(normalized)} "
        f"berhasil; {len(normalized) - len(result)} gagal."
    )

    return result


def fetch_quote(ticker: str) -> dict[str, Any] | None:
    """Quote ringkas untuk probe; bukan sumber data screening."""
    symbol = to_tradingview_symbol(ticker)
    body = _request("GET", f"/api/quote/{symbol}")
    data = body.get("data") or {}
    quote = data.get("data") if isinstance(data, dict) else None
    return quote if isinstance(quote, dict) else None
