"""Build the browser edition from the same AREI data as Streamlit."""
import json
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.real_estate_analysis import load_real_estate_data, clean_real_estate_data
from src.ncr import POINTS, MARKETS, SOURCE, FIELDS, FEED, read_feed

def export(out):
    base = clean_real_estate_data(load_real_estate_data()).assign(City="Gurugram")
    rows = base[FIELDS].values.tolist()
    if FEED.exists():
        feed, skipped = read_feed(FEED)
        if skipped:
            raise ValueError(f"Fix {skipped} duplicate or invalid records before publication")
        rows.extend(feed.values.tolist())
    payload = dict(markets=MARKETS, points=POINTS, source=SOURCE, rows=rows)
    out.mkdir(parents=True, exist_ok=True)
    (out/"data.json").write_text(json.dumps(payload, allow_nan=False, separators=(",",":")), encoding="utf8")

if __name__ == "__main__":
    export(Path(__file__).parent / "dist")
