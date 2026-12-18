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



# Approximate city reference points, never property or project coordinates.
POINTS = {
    "Delhi": (28.6791, 77.0697),
    "Gurugram": (28.4575, 77.0263),
    "Noida": (28.5355, 77.3910),
    "Greater Noida": (28.4744, 77.5040),
    "Ghaziabad": (28.6702, 77.4446),
    "Faridabad": (28.4211, 77.3078),
}


def regional_map(table, area):
    """Self-contained, north-up city locator. Only known city names and numbers enter the HTML."""
    from string import Template
    import json

    cities = []
    for name, rate, annual, half, size, cost, balance in table.itertuples(index=False, name=None):
        lat, lon = POINTS[name]
        cities.append(dict(name=name, lat=lat, lon=lon, rate=rate, annual=annual,
                           half=half, area=int(area), size=size, cost=cost, balance=balance))
    if not cities:
        return ""
    return Template("""
<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;font:14px system-ui,sans-serif;color:#13324a}
main{background:white;border:1px solid #ccdce3;border-radius:17px;overflow:hidden;
 display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr)}
#map{height:359px;position:relative;background-color:#edf5f6;
 background-image:linear-gradient(#d7e8e9 1px,transparent 1px),linear-gradient(90deg,#d7e8e9 1px,transparent 1px);
 background-size:8.33% 12.5%}
.pin{position:absolute;transform:translate(-50%,-50%);border:0;background:none;
 display:grid;justify-items:center;cursor:pointer;padding:0;color:#153450;
 font:600 13px system-ui;white-space:nowrap;min-height:44px}
.pin:before{content:'';width:14px;height:14px;border-radius:50%;background:var(--tone);
 border:3px solid white;box-shadow:0 0 0 1px var(--tone),0 3px 6px #15345033}
.pin span{margin-top:4px;background:#fff;padding:3px 6px;border-radius:6px}
.pin[aria-pressed=true] span,.pin:hover span{color:#fff;background:#14324b}
.pin[aria-pressed=true]:before{outline:4px solid #17385233}
.pin:focus-visible{outline:2px solid #214ea6;outline-offset:2px}
.north,.hint{position:absolute;font-size:11px;letter-spacing:1px;color:#415c71}
.north{right:12px;top:10px}.hint{left:14px;bottom:10px;letter-spacing:0}
aside{padding:23px;align-self:center}h2{margin:5px 0;font-size:24px}
small{font-size:11px;letter-spacing:1px;color:#45617b}
.row{display:flex;gap:8px;justify-content:space-between;padding:9px 0;border-bottom:1px solid #e2ebee}
#balance{font-weight:700;margin:12px 0}
a{color:#0a6279;font-weight:600}
footer{display:flex;gap:14px;flex-wrap:wrap;padding:8px 2px;font-size:12px}
@media(max-width:700px){main{display:block}#map{height:272px}.pin{font-size:11px}
 .pin span{padding:3px}.hint{font-size:10px}aside{padding:12px 16px}
 h2{font-size:20px}.row{padding:5px 0;font-size:13px}#balance{margin:8px 0}}
</style>
<main><div id="map" aria-label="Approximate city locations" role="group">
<span class="north">N ↑</span><span class="hint">Select a city · Approximate positions</span></div>
<aside aria-live="polite"><small>RESIDENTIAL   /   H1 2026</small><h2 id="title"></h2>
<div id="values"></div><div id="balance"></div>
<a id="link" target="_blank" rel="noopener noreferrer">Open street map ↗</a></aside></main>
<footer><span style="color:#006958">● Within budget</span><span style="color:#9f440f">● Over budget</span></footer>
<script>
const cities=$cities;
const get=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-IN');
const lakh=n=>'₹'+(n/100000).toFixed(2)+' L';
const tone=c=>c.balance>=0?'#006958':'#9f440f';
function show(c){
 document.querySelectorAll('.pin').forEach(b=>b.setAttribute('aria-pressed',b.textContent===c.name));
 get('title').textContent=c.name;
 get('values').replaceChildren();
 for(const [label,value] of [['Price per sq ft','₹'+fmt(c.rate)],['Annual change','+'+c.annual+'%'],
 ['Area in budget',fmt(c.size)+' sq ft'],[fmt(c.area)+' sq ft',lakh(c.cost)]]){
  const d=document.createElement('div'), b=document.createElement('b');
  d.className='row';b.textContent=value;d.append(label,b);get('values').append(d)
 }
 get('balance').style.color=tone(c);
 get('balance').textContent=lakh(Math.abs(c.balance))+(c.balance>=0?' left':' over budget');
 get('link').href='https://www.openstreetmap.org/?mlat='+c.lat+'&mlon='+c.lon+'#map=12/'+c.lat+'/'+c.lon;
}
for(const c of cities){
 const b=document.createElement('button'),label=document.createElement('span');
 b.className='pin';label.textContent=c.name;b.append(label);
 b.style.left=(14+(c.lon-77.0263)*148)+'%';
 b.style.top=(18+(28.6791-c.lat)*232)+'%';
 b.style.setProperty('--tone',tone(c));b.onclick=()=>show(c);get('map').append(b)
}
show(cities[0]);
</script></html>""").substitute(cities=json.dumps(cities))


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
    view_mode = st.radio("View", ["City cards", "NCR map"], horizontal=True, label_visibility="collapsed")
    if view_mode == "NCR map":
        markup = regional_map(table, area)
        if hasattr(st, "iframe"):
            st.iframe(markup, height="content", alt="NCR city budget map")
        else:
            from streamlit.components.v1 import html
            html(markup, height=606, scrolling=True)
    else:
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
