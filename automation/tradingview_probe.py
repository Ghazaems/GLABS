"""Probe TradingView Data API sebelum dijadikan sumber data.

Dijalankan manual lewat workflow ``tradingview-probe``. Script ini:
1. Memeriksa kredensial tanpa mencetak API key.
2. Mengambil candle harian beberapa simbol IDX.
3. Membandingkan bar terakhir dengan Yahoo untuk mendeteksi perbedaan
   penyesuaian (adjusted vs unadjusted).

Tidak menulis data produksi dan tidak mengubah dashboard.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from data import tradingview_fetcher

PROBE_TICKERS = (
    "BBCA",
    "BBRI",
    "BMRI",
    "TLKM",
    "ASII",
)
PROBE_INDICES = (
    "^JKSE",
    "^JKLQ45",
)


def _summary_path() -> Path | None:
    value = os.environ.get("GITHUB_STEP_SUMMARY")

    return Path(value) if value else None


def _emit(lines: list[str]) -> None:
    for line in lines:
        print(line)

    path = _summary_path()

    if path is not None:
        with path.open("a", encoding="utf-8") as target:
            target.write("\n".join(lines) + "\n")


def _describe_frame(frame: pd.DataFrame | None) -> dict[str, object]:
    if frame is None or frame.empty:
        return {"bars": 0}

    last = frame.iloc[-1]

    return {
        "bars": int(len(frame)),
        "first_date": frame.index[0].strftime("%Y-%m-%d"),
        "last_date": frame.index[-1].strftime("%Y-%m-%d"),
        "last_close": float(last["Close"]),
        "last_volume": float(last["Volume"]),
    }


def _compare_with_yahoo(
    ticker: str,
    tv_frame: pd.DataFrame | None,
) -> dict[str, object]:
    if tv_frame is None or tv_frame.empty:
        return {"status": "tidak ada data TradingView"}

    try:
        from data.yfinance_fetcher import fetch_daily as fetch_yahoo
        yahoo = fetch_yahoo(ticker, "1y")
    except Exception as error:  # noqa: BLE001 - probe harus tetap jalan
        return {
            "status": "Yahoo gagal",
            "error": type(error).__name__,
        }

    if yahoo is None or yahoo.empty:
        return {"status": "Yahoo kosong"}

    common = tv_frame.index.intersection(yahoo.index)

    if len(common) == 0:
        return {"status": "tidak ada tanggal yang sama"}

    tv_common = tv_frame.loc[common]
    yahoo_common = yahoo.loc[common]

    close_ratio = (
        tv_common["Close"] / yahoo_common["Close"]
    ).replace([float("inf"), float("-inf")], pd.NA).dropna()

    if close_ratio.empty:
        return {"status": "rasio tidak valid"}

    latest_date = common[-1]
    tv_last = tv_common.loc[latest_date]
    yahoo_last = yahoo_common.loc[latest_date]

    volume_equal = bool(
        abs(float(tv_last["Volume"]) - float(yahoo_last["Volume"]))
        <= max(1.0, abs(float(yahoo_last["Volume"])) * 1e-6)
    )

    return {
        "status": "ok",
        "compared_bars": int(len(common)),
        "latest_common_date": latest_date.strftime("%Y-%m-%d"),
        "latest_close_ratio_tv_over_yahoo": round(
            float(tv_last["Close"] / yahoo_last["Close"]),
            6,
        ),
        "ratio_min": round(float(close_ratio.min()), 6),
        "ratio_max": round(float(close_ratio.max()), 6),
        "ratio_stable": bool(
            close_ratio.max() - close_ratio.min() < 1e-4
        ),
        "latest_volume_equal": volume_equal,
        "yahoo_latest_date": yahoo.index[-1].strftime("%Y-%m-%d"),
    }


def main() -> int:
    lines: list[str] = [
        "# TradingView API probe",
        "",
        f"Waktu UTC: {datetime.now(timezone.utc).isoformat(timespec='seconds')}",
        f"Mode: `{tradingview_fetcher.api_mode()}`",
    ]

    if not tradingview_fetcher.is_configured():
        lines += [
            "",
            "**GAGAL:** secret `TRADINGVIEW_API_KEY` belum diset.",
            "Tambahkan di Settings -> Secrets and variables -> Actions.",
        ]
        _emit(lines)
        return 1

    report: dict[str, object] = {
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "mode": tradingview_fetcher.api_mode(),
        "tickers": {},
    }

    errors = 0
    lines += ["", "## Candle harian", "", "| Ticker | Simbol | Bar | Terakhir | Close |", "|---|---|---:|---|---:|"]

    for ticker in (*PROBE_TICKERS, *PROBE_INDICES):
        symbol = tradingview_fetcher.to_tradingview_symbol(ticker)

        try:
            frame = tradingview_fetcher.fetch_daily(ticker, "1y")
        except tradingview_fetcher.TradingViewError as error:
            errors += 1
            lines.append(
                f"| {ticker} | `{symbol}` | - | GAGAL | {error} |"
            )
            report["tickers"][ticker] = {  # type: ignore[index]
                "symbol": symbol,
                "error": str(error),
            }
            continue

        description = _describe_frame(frame)

        if description["bars"] == 0:
            errors += 1
            lines.append(
                f"| {ticker} | `{symbol}` | 0 | kosong | - |"
            )
        else:
            lines.append(
                f"| {ticker} | `{symbol}` | {description['bars']} | "
                f"{description['last_date']} | "
                f"{description['last_close']:.2f} |"
            )

        report["tickers"][ticker] = {  # type: ignore[index]
            "symbol": symbol,
            **description,
        }

    lines += ["", "## Perbandingan dengan Yahoo (BBCA)", ""]

    bbca = None
    try:
        bbca = tradingview_fetcher.fetch_daily("BBCA", "1y")
    except tradingview_fetcher.TradingViewError:
        pass

    comparison = _compare_with_yahoo("BBCA", bbca)
    report["yahoo_comparison"] = comparison

    if comparison.get("status") == "ok":
        lines += [
            f"- Bar yang sama: {comparison['compared_bars']}",
            f"- Tanggal terakhir sama: {comparison['latest_common_date']}",
            f"- Rasio close TV/Yahoo (bar terakhir): "
            f"{comparison['latest_close_ratio_tv_over_yahoo']}",
            f"- Rentang rasio: {comparison['ratio_min']} s/d "
            f"{comparison['ratio_max']}",
            f"- Rasio stabil (perbedaan < 0.01%): "
            f"{comparison['ratio_stable']}",
            f"- Volume bar terakhir identik: "
            f"{comparison['latest_volume_equal']}",
            f"- Tanggal terakhir Yahoo: {comparison['yahoo_latest_date']}",
        ]
    else:
        lines.append(f"- {comparison.get('status')}")

    lines += [
        "",
        "## Arti hasil",
        "",
        "- `Rasio stabil = True` berarti selisih TV vs Yahoo hanya faktor "
        "penyesuaian dividen, bukan data rusak.",
        "- Jika volume identik dan rasio stabil, bar terbaru TV aman untuk "
        "*latest-bar splice* di atas histori Yahoo tanpa mengubah skor.",
        "- Jika rasio tidak stabil, jangan jadikan TV sumber utama dulu.",
    ]

    output = Path(
        os.environ.get("PROBE_OUTPUT", "tradingview_probe.json")
    )
    output.write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    lines += ["", f"Laporan JSON: `{output}`"]

    _emit(lines)

    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
