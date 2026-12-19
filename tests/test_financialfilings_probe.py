import unittest
from unittest.mock import patch

from automation.financialfilings_probe import Probe, coverage, valid_number


class FinancialFilingsProbeTests(unittest.TestCase):
    def test_credit_guard_stops_before_network(self):
        probe = Probe("test-key")
        probe.reserved = 2
        with patch("urllib.request.build_opener") as opener:
            with self.assertRaisesRegex(ValueError, "budget"):
                probe.get("/companies/1/financials/", 40)
            opener.assert_not_called()

    def test_zero_and_negative_are_present_but_invalid_numbers_are_missing(self):
        for value in (0, "0", "-22.47", "1234.56"):
            self.assertTrue(valid_number(value))
        for value in (None, True, "NaN", "Infinity", "", "-"):
            self.assertFalse(valid_number(value))

    def test_summary_has_coverage_without_raw_values(self):
        payload = {"company_id": 1, "periods": [{
            "fiscal_year": 2025, "fiscal_period": "FY", "statements": [{
                "statement_type": "IS", "currency": {"code": "IDR"},
                "consolidation_basis": "consolidated", "line_items": [
                    {"code": "revenue", "value": "123456789.12"},
                    {"code": "net_income", "value": None},
                ],
            }],
        }]}
        summary = "\n".join(coverage(payload, 1))
        self.assertIn("| 2025 | 1 | 0 | 0 | 1 | 1 |", summary)
        self.assertIn("FY2023: annual period not returned", summary)
        self.assertIn("FY2024: annual period not returned", summary)
        self.assertNotIn("123456789", summary)
        with self.assertRaisesRegex(ValueError, "contract"):
            coverage(payload, 2)

    def test_reject_duplicate_periods(self):
        period = {"fiscal_year": 2025, "fiscal_period": "FY", "statements": []}
        with self.assertRaisesRegex(ValueError, "Duplicate annual"):
            coverage({"company_id": 1, "periods": [period, period]}, 1)


if __name__ == "__main__":
    unittest.main()
