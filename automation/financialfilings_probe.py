"""One-company API smoke test. Emit coverage counts, never financial figures."""

from collections import Counter
from decimal import Decimal, InvalidOperation
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.request


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, newurl):
        return None


class Probe:
    def __init__(self, key):
        self.key = key
        self.reserved = 0
        self.charged = 0
        self.known_charges = True

    def get(self, path, cost):
        if self.reserved + cost > 41:
            raise ValueError("Probe credit budget exceeded before request")
        self.reserved += cost
        request = urllib.request.Request(
            "https://api.financialreports.eu" + path,
            headers={"X-API-Key": self.key, "Accept": "application/json"},
        )
        try:
            with urllib.request.build_opener(NoRedirect).open(request, timeout=45) as response:
                charged = response.headers.get("X-Credits-Charged")
                if charged and charged.isascii() and charged.isdecimal():
                    self.charged += int(charged)
                    if self.charged > 41:
                        raise ValueError("Actual credit charge exceeded probe budget")
                else:
                    self.known_charges = False
                payload = response.read(10_000_001)
                if len(payload) > 10_000_000:
                    raise ValueError("API response exceeds probe size limit")
                return json.loads(payload)
        except urllib.error.HTTPError as error:
            raise ValueError(f"API request rejected: HTTP {error.code}; body withheld") from None
        except (urllib.error.URLError, TimeoutError):
            raise ValueError("API request failed; no automatic retry") from None


def valid_number(value):
    if value is None or isinstance(value, bool):
        return False
    try:
        return Decimal(str(value)).is_finite()
    except InvalidOperation:
        return False


def coverage(payload, company_id):
    if payload.get("company_id") != company_id or not isinstance(payload.get("periods"), list):
        raise ValueError("Unexpected financials contract; no data saved")
    lines = ["## UNVR annual API fetch test", "", "HTTP 200; financials contract validated.", "",
             "| FY | IS values | BS values | CFS values | Empty/invalid cells | Missing release timestamps |",
             "|---|---:|---:|---:|---:|---:|"]
    seen = set()
    available = {}
    for period in payload["periods"]:
        year = period.get("fiscal_year")
        if period.get("fiscal_period") != "FY" or year not in (2023, 2024, 2025):
            continue
        if year in seen or not isinstance(period.get("statements"), list):
            raise ValueError("Duplicate annual period or invalid statements")
        seen.add(year)
        counts = Counter()
        missing = 0
        missing_release = 0
        items = {}
        for statement in period["statements"]:
            kind = statement.get("statement_type")
            if kind not in ("IS", "BS", "CFS") or not isinstance(statement.get("line_items"), list):
                raise ValueError("Unexpected statement contract")
            source = statement.get("source_filing") or {}
            for item in statement["line_items"]:
                code = item.get("code")
                if not isinstance(code, str) or (kind, code) in items:
                    raise ValueError("Invalid or duplicate financial metric")
                present = valid_number(item.get("value"))
                counts[kind] += int(present)
                missing += int(not present)
                released = item.get("available_at") or source.get("release_datetime")
                missing_release += int(present and not released)
                currency = item.get("currency") or statement.get("currency")
                if isinstance(currency, dict):
                    currency = currency.get("code")
                items[(kind, code)] = (present, currency, statement.get("consolidation_basis"))
        available[year] = items
        lines.append(f"| {year} | {counts['IS']} | {counts['BS']} | {counts['CFS']} | {missing} | {missing_release} |")
    for year in sorted({2023, 2024, 2025} - seen):
        lines.append(f"\nFY{year}: annual period not returned by FF under the requested trust filter.")
    for year in (2025, 2024):
        current = available.get(year, {})
        previous = available.get(year - 1, {})
        pairs = sum(1 for code, value in current.items()
                    if value[0] and previous.get(code, (False,))[0]
                    and value[1:] == previous[code][1:])
        lines.append(f"\nFY{year}: {pairs} metrics have numeric prior-year counterparts on matching currency/basis; per-share split comparability still requires review.")
    if not seen:
        raise ValueError("No requested annual periods returned; no data saved")
    return lines


def main():
    key = os.environ.get("FINANCIALFILINGS_API_KEY", "").strip()
    if not key:
        raise ValueError("API secret is missing")
    reports = json.loads(Path("web/fundamental-annual.json").read_text(encoding="utf-8"))["reports"]
    if "UNVR" in reports:
        raise ValueError("UNVR is already present; probe stopped before spending credits")
    probe = Probe(key)
    companies = probe.get("/companies/?ticker=UNVR&countries=ID&page_size=2", 1)
    results = companies.get("results")
    if companies.get("count") != 1 or not isinstance(results, list) or len(results) != 1:
        raise ValueError("UNVR lookup is ambiguous or unavailable")
    company_id = results[0].get("id")
    if not isinstance(company_id, int) or isinstance(company_id, bool) or company_id < 1:
        raise ValueError("Invalid company ID")
    payload = probe.get(
        f"/companies/{company_id}/financials/?fiscal_period=FY&fiscal_year_from=2023"
        "&fiscal_year_to=2025&min_trust_tier=verified", 40,
    )
    lines = coverage(payload, company_id)
    charged = str(probe.charged) if probe.known_charges else "unconfirmed: one or more charge headers absent"
    lines += [f"\nActual charged credits: {charged}.",
              "\nReserved endpoint budget: 41 credits. No retries.",
              f"\nSource endpoint: https://api.financialreports.eu/companies/{company_id}/financials/",
              "\nOnly coverage counts are reported. Financial figures were held in process memory and discarded."]
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as output:
        output.write("\n".join(lines) + "\n")
    print("UNVR financials fetched and checked. See summary for coverage counts.")


if __name__ == "__main__":
    try:
        main()
    except json.JSONDecodeError:
        sys.exit("API did not return valid JSON. Response body withheld.")
    except ValueError as error:
        sys.exit(str(error))
    except (KeyError, TypeError, InvalidOperation):
        # Never publish provider response fragments, which can contain raw financials.
        sys.exit("UNVR probe failed a connection or contract check. No financial data was saved.")
