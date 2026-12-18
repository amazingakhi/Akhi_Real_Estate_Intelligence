from io import StringIO
import pytest
from src.ncr import compare, read_feed, search, MARKETS, EXTRA

def test_comparison():
    city = compare(["Delhi"], 26027000, 1000).iloc[0]
    assert city["Balance INR"] == 0 and city["Sq ft in budget"] == 1000
    assert len(compare(MARKETS, 10000000, 1000)) == 6
    assert compare(["Noida"], 10000000, 1000).iloc[0]["Balance INR"] < 0

def test_import_and_scope():
    row = "Noida,Sector 44,Flat,2,850,8000000,fixture,2025-05-01\n"
    data, skipped = read_feed(StringIO(",".join(EXTRA)+"\n"+row*2+
        row.replace("Noida","Greater Noida")+row.replace("850","-1")+
        row.replace("Noida","Unknown")+row.replace("2025","2099")))
    assert skipped == 4
    assert len(search(data, ["Noida"], "sector 44", 2, 8000000)) == 1
    assert search(data, ["Delhi"], "", "Any", 9000000).empty
    assert search(data, ["Noida"], "", 2, 7999999).empty
    assert search(data, ["Noida"], "", 3, 8000000).empty

def test_reject_missing_headers():
    with pytest.raises(ValueError, match="Missing fields"):
        read_feed(StringIO("City\nDelhi"))


def test_saved_keys():
    from src.ncr import listing_key
    existing = {"Locality": "Sector 79", "Area": 1100, "Price": 12000000}
    assert listing_key(existing) == "Sector 79|1100|12000000"
    assert listing_key(dict(existing, _archive_key="a")) != listing_key(dict(existing, _archive_key="b"))


def test_regional_map_respects_filters_and_budget():
    from src.ncr import POINTS, regional_map
    import json
    assert set(POINTS) == set(MARKETS)
    html = regional_map(compare(["Noida"], 15109000, 1000), 1000)
    data = json.loads(html.split("const cities=")[1].split(";")[0])
    assert [row["name"] for row in data] == ["Noida"]
    assert data[0]["balance"] == 0
    assert data[0]["lat"] == POINTS["Noida"][0]
    assert regional_map(compare([], 1000, 1000), 1000) == ""
