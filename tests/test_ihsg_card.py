from datetime import date
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock

from data.ihsg_card import build_snapshot, write_snapshot

class TestIHSGCard(unittest.TestCase):
    def source(self):
        return {"provider":"purbayasadewa.id","session":"2026-10-13","fallback":False}
    def rows(self, last=101):
        return [{"date":"2026-10-12","close":100},{"date":"2026-10-13","close":last}]
    def test_up(self):
        d=build_snapshot(self.rows(), "2026-10-13", self.source())
        self.assertEqual(d["latest"]["change_pct"],1)
    def test_down(self):
        self.assertEqual(build_snapshot(self.rows(99),"2026-10-13",self.source())["latest"]["change"],-1)
    def test_flat(self):
        self.assertEqual(build_snapshot(self.rows(100),"2026-10-13",self.source())["latest"]["change_pct"],0)
    def test_stale(self):
        with self.assertRaises(ValueError):build_snapshot(self.rows()[:1],"2026-10-13",self.source())
    def test_duplicate(self):
        with self.assertRaises(ValueError):build_snapshot(self.rows()+self.rows(),"2026-10-13",self.source())
    def test_future(self):
        with self.assertRaises(ValueError):build_snapshot(self.rows()+[{"date":"2026-10-14","close":105}],"2026-10-13",self.source())
    def test_invalid_close(self):
        for value in [None,True,0,-1,float("nan"),float("inf"),"100"]:
            with self.subTest(value=value),self.assertRaises(ValueError):build_snapshot(self.rows(value),"2026-10-13",self.source())
    def test_wrong_source_session(self):
        source=self.source();source["session"]="2026-10-12"
        with self.assertRaises(ValueError):build_snapshot(self.rows(),"2026-10-13",source)
    def test_unknown_source(self):
        source=self.source();source["provider"]="demo"
        with self.assertRaises(ValueError):build_snapshot(self.rows(),"2026-10-13",source)
    def test_missing_previous(self):
        with self.assertRaises(ValueError):build_snapshot(self.rows()[1:],"2026-10-13",self.source())
    def test_weekend(self):
        with self.assertRaises(ValueError):build_snapshot([{"date":"2026-10-11","close":98}]+self.rows(),"2026-10-13",self.source())
    def test_sorted(self):
        self.assertEqual(build_snapshot(list(reversed(self.rows())),"2026-10-13",self.source())["latest"]["close"],101)

    def test_write_snapshot_uses_the_screening_bars_and_keeps_previous_file_on_stale_data(self):
        close = Mock()
        close.tail.return_value.items.return_value = [
            (date(2026, 10, 12), 100),
            (date(2026, 10, 13), 101),
        ]
        with TemporaryDirectory() as directory:
            output = Path(directory) / "ihsg_card_data.json"
            payload = write_snapshot({"Close": close}, "2026-10-13", self.source(), output)
            self.assertEqual(json.loads(output.read_text(encoding="utf-8")), payload)
            self.assertEqual(payload["latest"]["change_pct"], 1)
            self.assertEqual(payload["source"], self.source())
            close.tail.return_value.items.return_value.pop()
            with self.assertRaises(ValueError):
                write_snapshot({"Close": close}, "2026-10-13", self.source(), output)
            self.assertEqual(json.loads(output.read_text(encoding="utf-8")), payload)

if __name__=="__main__":unittest.main()
