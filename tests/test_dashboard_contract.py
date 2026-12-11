"""Static contract tests for the generated VWAP dashboard."""
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "web" / "index.html"
COCKPIT = ROOT / "web" / "cockpit.js"
MAIN = ROOT / "main.py"
SCREENING_WORKFLOW = ROOT / ".github" / "workflows" / "daily-screening.yml"


class DashboardContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index = INDEX.read_text(encoding="utf-8")
        cls.cockpit = COCKPIT.read_text(encoding="utf-8")
        cls.main = MAIN.read_text(encoding="utf-8")
        cls.screening_workflow = SCREENING_WORKFLOW.read_text(encoding="utf-8")

    def test_dashboard_exposes_multi_horizon_decision(self):
        for marker in (
            "Rolling VWAP 5/20/60",
            "vwap_signal",
            "vwap_analysis",
            "sortScreener('vwap_signal')",
            "vwapBadge(r.vwap_signal)",
        ):
            self.assertIn(marker, self.index)

    def test_html_preserves_all_six_vwap_signals(self):
        for signal in ("BUY", "HOLD", "WAIT", "REDUCE", "EXIT", "AVOID"):
            self.assertIn(f'{signal}: "{signal}"', self.index)
        self.assertNotIn("vwapDisplaySignal", self.index)

    def test_market_overview_widget_replaces_the_old_vwap_card(self):
        for marker in (
            "overview-analysis-grid",
            "grid-template-columns: minmax(0,1fr) minmax(0,1fr) minmax(0,1.35fr)",
            ".market-overview-card { grid-column: span 2; }",
            ".market-overview-frame { display: block; width: 100%; height: 560px; border: 0; }",
            'id="market-overview-title"',
            'loading="lazy"',
            "https://www.tradingview-widget.com/embed-widget/market-overview/",
        ):
            self.assertIn(marker, self.index)
        self.assertNotIn("Distribusi skor", self.index)
        self.assertNotIn("scoredist-text", self.index)
        self.assertNotIn("scoredist-bars", self.index)
        self.assertNotIn("vwap-signal-list", self.index)

    def test_overview_uses_official_crypto_screener_and_keeps_the_trend_card(self):
        overview, trend = self.index.split('<details class="trend-overview">', 1)
        trend = trend.split("</details>", 1)[0]
        self.assertIn(
            'src="https://widgets.tradingview-widget.com/w/en/tv-screener.js"',
            overview,
        )
        self.assertIn(
            '<tv-screener screener-type="crypto-coins" columns="overview" theme="dark" transparent>',
            overview,
        )
        self.assertIn('id="trend-gauge"', trend)
        self.assertIn("openOverviewList('trend')", trend)

    def test_home_omits_comparative_and_support_resistance_cards(self):
        for removed in (
            'id="cs-text"',
            'id="cs-footer"',
            'id="sr-rows"',
            'getElementById("cs-text")',
            'getElementById("cs-footer")',
            'getElementById("sr-rows")',
            "Comparative strength vs IHSG",
            "Support &amp; resistance terdekat",
        ):
            self.assertNotIn(removed, self.index)
        for retained in (
            '"csKey": "comparative_strength_daily"',
            '"supportKey": "support_daily"',
            '"resistanceKey": "resistance_daily"',
        ):
            self.assertIn(retained, self.index)

    def test_signal_breakdown_is_fitted_bar_chart(self):
        for marker in (
            'id="signal-bar-chart"',
            "signal-bar-value",
            "signal-bar-fill",
            "maximumSignalCount",
            "const barHeight = (count / maximumSignalCount) * 82",
            "height:var(--bar-height)",
            "grid-template-columns:repeat(3,minmax(0,1fr))",
            "grid-column:1/-1",
        ):
            self.assertIn(marker, self.index)
        self.assertNotIn("--bar-width:", self.index)
        stage_css = self.index.split(".signal-bar-stage{", 1)[1].split("}", 1)[0]
        fill_css = self.index.split(".signal-bar-fill{", 1)[1].split("}", 1)[0]
        self.assertIn("background:transparent", stage_css)
        self.assertIn("box-shadow:none", stage_css)
        self.assertIn("box-shadow:none", fill_css)
        self.assertNotIn("sig-rows", self.index)
        self.assertNotIn('id="sig-track"', self.index)
        self.assertNotIn('id="count-beli"', self.index)


    def test_toggle_has_isolated_daily_weekly_swing_data(self):
        for marker in (
            'id="style-daily"',
            'id="style-weekly"',
            'id="style-swing"',
            'let currentStyle = "daily"',
            '"score_daily"',
            '"signal_daily"',
            '"score_swing"',
            '"signal_swing"',
            "styleRows = wl.filter",
            "Menunggu screening otomatis berikutnya",
            "calc(33.333% - 2px)",
            "weekly: 100",
            "swing: 200",
        ):
            self.assertIn(marker, self.index)

    def test_autonomous_screening_is_market_session_aware(self):
        for marker in (
            '"last_price_date": date_string',
            '"market_data_date": market_data_date',
            '"screening_session_date": screening_session_date',
            'os.environ.get("SCREENING_SESSION_DATE")',
        ):
            self.assertIn(marker, self.main)

        for marker in (
            'cron: "10 9 * * 1-5"',
            'cron: "27,53 9-16 * * 1-5"',
            "python -m automation.pipeline_health",
            "python -m automation.provider_freshness",
            "EXPECTED_SESSION_DATE:",
            "steps.probe.outputs.ready",
            "RECOVERY_SESSION:",
            "ref: main",
            "SCREENING_SESSION_DATE:",
            "EXPECTED_SESSION_DATE:",
            "workflow_run:",
            '"Daily Backtest (500 Emiten IDX)"',
        ):
            self.assertIn(marker, self.screening_workflow)

        # Session logic moved out of YAML into executable, behavior-tested code.
        health = (ROOT / "automation" / "pipeline_health.py").read_text(encoding="utf-8")
        calendar = (ROOT / "automation" / "market_calendar.py").read_text(encoding="utf-8")
        for marker in ("completed_session", "screening_errors", "session-already-complete", "obsolete-recovery-request"):
            self.assertIn(marker, health)
        for marker in ('ZoneInfo("Asia/Jakarta")', "time(16, 0)", "HOLIDAYS", "calendar not verified"):
            self.assertIn(marker, calendar)

        self.assertNotIn(
            'generated.astimezone(ZoneInfo("Asia/Jakarta")).date()',
            self.screening_workflow,
        )

    def test_validation_workflows_are_paused_until_owner_approval(self):
        for name in ("weekly-ic-validation.yml", "monthly-validation.yml"):
            workflow = (ROOT / ".github" / "workflows" / name).read_text(
                encoding="utf-8"
            )
            self.assertIn("workflow_dispatch:", workflow)
            self.assertIn("if: ${{ false }}", workflow)
            self.assertNotIn("  schedule:", workflow)
            self.assertNotIn("  push:", workflow)
            self.assertIn("python evaluate_ic.py", workflow)
            self.assertIn("python evaluate_wyckoff.py", workflow)

    def test_coverage_card_is_last_in_reports_not_home(self):
        home_start = self.index.index('id="view-overview"')
        report_start = self.index.index('id="view-laporan"')
        report_end = self.index.index("</div><!-- /view-laporan -->")
        coverage = self.index.index('id="coverage-text"')
        self.assertGreater(coverage, report_start)
        self.assertLess(coverage, report_end)
        self.assertNotIn('id="coverage-text"', self.index[home_start:report_start])
        self.assertEqual(self.index.count('id="coverage-text"'), 1)
        self.assertEqual(self.index.count('id="coverage-stamp"'), 1)

    def test_publication_fails_closed_on_bad_data(self):
        for marker in (
            "MINIMUM_FETCH_COVERAGE_PCT",
            "MINIMUM_SUCCESS_COVERAGE_PCT",
            "MINIMUM_DOMINANT_DATE_PCT",
            "Fetch coverage terlalu rendah untuk publikasi",
            "Analysis coverage terlalu rendah untuk publikasi",
            "Tanggal data tidak konsisten untuk publikasi",
            '"quality_gate": "passed"',
            '"indicator": "rolling_vwap_on_daily_bars"',
            "robust_report",
            "ENABLE_RESEARCH_CALIBRATION",
            '"research_calibration_enabled": ENABLE_RESEARCH_CALIBRATION',
        ):
            self.assertIn(marker, self.main)

    def test_forward_and_backtest_share_execution_contract(self):
        contract = (ROOT / "analysis_contract.py").read_text(encoding="utf-8")
        backtest = (ROOT / "backtest.py").read_text(encoding="utf-8")
        forward = (ROOT / "forward_test.py").read_text(encoding="utf-8")
        self.assertIn("HORIZONS = (5, 20, 60)", contract)
        self.assertIn("holding_exit_index", backtest)
        self.assertIn("holding_exit_index", forward)
        self.assertIn("vwap_distance_", backtest)
        self.assertNotIn("VWAP_POSITION_RANK", backtest)

    def test_backend_computes_daily_without_copying_weekly(self):
        for marker in (
            "trend_daily = trend_structure",
            "window=2",
            "support_resistance_daily",
            "lookback=20",
            "cs_ihsg_daily",
            "window=5",
            "scored_daily = compute_score",
            'timeframe="daily"',
            'timeframe="weekly"',
            'timeframe="swing"',
            '"score_daily": scored_daily["score"]',
            '"signal_daily": signal_daily',
            '"composite_daily"',
            '"composite_swing"',
            "scored_swing = compute_score",
        ):
            self.assertIn(marker, self.main)

        self.assertIn(
            "scored_swing = compute_score(\n"
            "        trend_swing,\n"
            "        wyckoff_swing,",
            self.main,
        )
        self.assertIn("wyckoff_daily", self.main)
        self.assertIn("wyckoff_swing", self.main)


    def test_volatility_chart_uses_one_close_trend_color_and_calm_projection(self):
        for marker in (
            "vol-history-line",
            "vol-history-area",
            "vol-projection-line",
            "vol-terminal-marker",
            "vol-end-marker",
            "vol-history-reveal",
            "vol-tooltip-card",
            "showVolatilityTooltip",
            "hideVolatilityTooltip",
            "vol-crosshair-",
            "vol-axis-pill",
            "volatilityClosingTrend",
            "prefers-reduced-motion: reduce",
            'bullish ? "#32d74b" : "#ff453a"',
            'stroke="#60a5fa"',
            'pathLength="1"',
            'stroke-dasharray: 2 7',
            "Rentang volatilitas GARCH 95%",
        ):
            self.assertIn(marker, self.index)

        for obsolete in (
            "vol-history-segment",
            "vol-projection-reveal",
            "vol-dash-flow",
        ):
            self.assertNotIn(obsolete, self.index)


    def test_backtest_renderer_uses_report_statistics_without_screening_data(self):
        backtest_renderer = self.index.split("async function loadBacktestReport()", 1)[1]
        backtest_renderer = backtest_renderer.split("\nasync function ", 1)[0]
        self.assertIn("const bySignal = data.by_signal || {};", backtest_renderer)
        self.assertIn(
            'renderCandidateReport("backtest", bySignal, data.generated_at);',
            backtest_renderer,
        )
        self.assertNotIn("data.watchlist", backtest_renderer)

    def test_validation_panels_and_fetches_are_removed_from_web(self):
        for removed in (
            "Validasi VWAP",
            "Validasi Wyckoff",
            'id="ic-body"',
            'id="wyckoff-validation-body"',
            "renderVWAPICSummary",
            "renderWyckoffValidationSummary",
            "loadICReport",
            "loadWyckoffValidationReport",
            'fetch("ic_data.json"',
            'fetch("wyckoff_ic_data.json"',
        ):
            self.assertNotIn(removed, self.index)
        for retained in (
            "loadBacktestReport",
            "loadForwardReport",
            "renderForwardICSummary",
            '"wyckoffKey": "wyckoff_daily"',
            '"wyckoffKey": "wyckoff_swing"',
        ):
            self.assertIn(retained, self.index)
        self.assertNotIn('src="workspace.js"', self.index)

    def test_api_payloads_are_bounded(self):
        chat = (ROOT / "web" / "api" / "chat.js").read_text(encoding="utf-8")
        unlock = (ROOT / "web" / "api" / "unlock.js").read_text(encoding="utf-8")
        for marker in (
            "MAX_QUESTION_CHARS",
            "MAX_WATCHLIST_ITEMS",
            "MAX_FILE_BASE64_CHARS",
            "compactWatchlist",
            "ALLOWED_FILE_TYPES",
        ):
            self.assertIn(marker, chat)
        security = (ROOT / "web" / "lib" / "security.js").read_text(encoding="utf-8")
        self.assertIn("SESSION_DAYS = 7", security)
        self.assertIn("SameSite=Strict", unlock)
        self.assertIn("Retry-After", unlock)

    def test_cockpit_has_three_vwap_lines_and_risk_context(self):
        for marker in (
            "VWAP 5D",
            "VWAP 20D",
            "VWAP 60D",
            "Protective stop",
            "next_session_open",
            "Confidence sengaja tidak ditampilkan",
        ):
            self.assertIn(marker, self.cockpit)

    def test_old_single_vwap_panel_is_removed(self):
        self.assertNotIn("VWAP MINGGUAN", self.cockpit)


if __name__ == "__main__":
    unittest.main()
