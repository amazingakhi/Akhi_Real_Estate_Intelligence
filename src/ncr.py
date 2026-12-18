"""Delhi NCR benchmarks and local, source-labelled inventory."""
from pathlib import Path
import pandas as pd

SOURCE = "https://www.knightfrank.co.in/site-assets/research/india-real-estate--office-and-residential-market-report-h1-2026.pdf#page=81"
# Knight Frank Research, H1 2026, weighted residential price (INR/sq ft), YoY %, 6m %.
MARKETS = {
    "Delhi": (26027, 18, 16),
    "Gurugram": (18354, 6, 3),
    "Noida": (15109, 8, 4),
    "Greater Noida": (9734, 6, 2),
    "Ghaziabad": (9668, 15, 13),
    "Faridabad": (8370, 18, 14),
}
FIELDS = ["City", "Locality", "Property Type", "BHK_Count", "Area", "Price"]
EXTRA = FIELDS + ["Source", "AsOf"]
FEED = Path(__file__).resolve().parents[1] / "data/raw/ncr_listings.csv"


def compare(cities, budget, area):
    rows = []
    for city in cities:
        rate, annual, half = MARKETS[city]
        cost = rate * area
        rows.append((city, rate, annual, half, budget // rate, cost, budget - cost))
    return pd.DataFrame(rows, columns=["City", "INR/sq ft", "YoY %", "6 months %",
                                       "Sq ft in budget", "Cost INR", "Balance INR"])


def read_feed(path):
    data = pd.read_csv(path, dtype=str)
    missing = set(EXTRA) - set(data)
    if missing:
        raise ValueError("Missing fields: " + ", ".join(sorted(missing)))
    data = data[EXTRA].apply(lambda column: column.str.strip())
    valid = data.notna().all(axis=1) & data.ne("").all(axis=1)
    names = {c.casefold(): c for c in MARKETS}
    names.update({"gurgaon": "Gurugram", "new delhi": "Delhi"})
    data["City"] = data.City.str.casefold().map(names)
    valid &= data.City.notna()
    for field, low, high in [("BHK_Count", 0, 50), ("Area", 1, 10000000), ("Price", 1, 10**12)]:
        values = pd.to_numeric(data[field], errors="coerce")
        valid &= values.between(low, high) & (values % 1 == 0)
        data[field] = values
    dates = pd.to_datetime(data.AsOf, format="%Y-%m-%d", errors="coerce")
    valid &= dates.le(pd.Timestamp.now().normalize())
    cleaned = data.loc[valid].drop_duplicates().copy()
    return cleaned, len(data) - len(cleaned)


def search(data, cities, query, bhk, budget):
    mask = data.City.isin(cities) & data.Price.le(budget)
    if query.strip():
        mask &= data.Locality.str.contains(query.strip(), case=False, regex=False, na=False)
    if bhk != "Any":
        mask &= data.BHK_Count.eq(bhk)
    return data.loc[mask].sort_values("Price", kind="stable")


def show_ncr(base):
    import streamlit as st
    st.markdown("""
    <style>
    .ncr-banner{padding:26px 30px;border-radius:20px;background:radial-gradient(ellipse at top right,#156960,transparent 62%),#10243d}
    .ncr-banner div{color:#fff!important;font-size:clamp(26px,4vw,46px)!important;font-weight:700;letter-spacing:-1px;line-height:1.12;margin:10px 0}
    .ncr-banner small{color:#a2f4db!important;font-weight:650;letter-spacing:2px}
    .ncr-banner span{color:#dbeafe!important;font-size:15px}
    .ncr-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:10px 0}
    @media(max-width:1120px){.ncr-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:740px){.ncr-grid{grid-template-columns:minmax(0,1fr)}}
    .ncr-card div{flex-wrap:wrap}
    [data-testid="stMainBlockContainer"]{padding-top:4rem!important}
    .ncr-card{padding:19px 20px;border-radius:16px;background:white;border:1px solid #d5e3eb;box-shadow:0 3px 8px #16365908}
    .ncr-card div{display:flex;justify-content:space-between;align-items:center;color:#334155!important;font-size:14px!important;gap:7px}
    .ncr-card strong{font-size:18px!important;color:#132e47!important}
    .ncr-card b{font-size:25px!important;color:#132e47!important}
    .ncr-card i{display:block;height:6px;border-radius:5px;background:#0e9483;margin:12px 0}
    .ncr-card small{font-size:13px!important;color:#116758!important}
    </style>
    <div class="ncr-banner"><small>AREI  /  RESIDENTIAL RESEARCH</small>
    <div>Delhi NCR property explorer</div>
    <span>Compare six cities and see how far your budget goes.</span></div>
    """, unsafe_allow_html=True)
    st.caption(f"[Knight Frank Research · Jan–Jun 2026]({SOURCE}) · Weighted city averages. Historical reference only. Actual prices and transaction fees vary.")
    cities = st.multiselect("Compare cities · leave empty for all six", list(MARKETS)) or list(MARKETS)
    left, right = st.columns(2)
    budget = left.number_input("Budget (₹ lakh)", 1, 100000, 150) * 100000
    area = right.number_input("Target area (sq ft)", 100, 100000, 1200, step=50)
    table = compare(cities, budget, area).sort_values("INR/sq ft")
    count = int((table["Balance INR"] >= 0).sum())
    st.caption(f"{count} of {len(table)} cities fit your target at the benchmark rate · Sorted by price per sq ft")
    cards = []
    for city, rate, yoy, half, size, cost, balance in table.itertuples(index=False, name=None):
        color = "#0b7064" if balance >= 0 else "#a84b17"
        status = "left" if balance >= 0 else "over budget"
        cards.append(f"""<section class="ncr-card">
        <div><strong>{city}</strong><small>{yoy:+}% YoY</small></div>
        <div><b>₹{rate:,}</b> per sq ft</div>
        <i style="width:{100*rate/max(v[0] for v in MARKETS.values()):.2f}%"></i>
        <div>In budget <strong>{size:,} sq ft</strong></div>
        <div>{area:,} sq ft <strong>₹{cost/100000:.2f} L</strong></div>
        <div style="margin-top:8px"><span style="color:{color}!important">₹{abs(balance)/100000:.2f} L {status}</span>6 mo {half:+}%</div>
        </section>""")
    st.markdown('<div class="ncr-grid">' + ''.join(cards) + '</div>', unsafe_allow_html=True)
    report = table.assign(Period="H1 2026", Budget_INR=budget, Target_sq_ft=area, Source=SOURCE)
    st.download_button("Download city comparison", report.to_csv(index=False).encode("utf-8-sig"),
                       "AREI_NCR_H1_2026.csv", "text/csv")
    st.subheader("Search listing records")
    inventory = base.assign(City="Gurugram", Source="Gurugram archive", AsOf="Undated")[EXTRA]
    if FEED.exists():
        try:
            extra, skipped = read_feed(FEED)
            inventory = pd.concat([inventory, extra], ignore_index=True)
            if skipped:
                st.warning(f"{skipped} duplicate or invalid rows excluded from the regional feed.")
        except (ValueError, OSError, pd.errors.ParserError) as exc:
            st.warning(f"Regional file unavailable. Showing the original archive. {exc}")
    uncovered = [city for city in cities if city not in set(inventory.City)]
    if uncovered:
        st.info("City benchmarks only · No listing feed for " + ", ".join(uncovered) + ".")
    if len(uncovered) == len(cities):
        return
    st.caption("Uses the cities and budget above. Archived asking prices may differ from city averages. Availability is unconfirmed.")
    left, right = st.columns([3, 1])
    query = left.text_input("Find a locality", placeholder="e.g. Sector 56")
    bhk = right.selectbox("Bedrooms", ["Any"] + sorted(inventory.BHK_Count.dropna().astype(int).unique().tolist()))
    matches = search(inventory, cities, query, bhk, budget)
    st.write(f"{len(matches):,} matches · lowest price first")
    if matches.empty:
        st.info("Increase your budget or clear the locality and bedroom filters.")
        return
    view = matches.copy()
    view["₹ lakh"] = (view.Price / 100000).round(2)
    view["₹/sq ft"] = (view.Price / view.Area).round()
    st.dataframe(view[["City", "Locality", "₹ lakh", "BHK_Count", "Area", "₹/sq ft", "Property Type", "Source", "AsOf"]]
                 .rename(columns={"BHK_Count": "BHK", "Area": "Sq ft", "AsOf": "As of"}),
                 hide_index=True, use_container_width=True)


def listing_key(record):
    """Keep older saved items removable while distinguishing same-price homes."""
    return record.get("_archive_key") or f"{record['Locality']}|{record['Area']}|{record['Price']}"
