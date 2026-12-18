# AREI • Delhi NCR

On Windows install Python 3.11 or 3.12, extract the whole project, and open the folder containing this file in VS Code. Double-click Start-AREI.cmd. The launcher creates a local virtual environment, installs requirements and starts Streamlit on http://localhost:8501. Refresh once if the browser opens before startup completes. Keep the terminal open and stop with Ctrl+C. No account or payment key is required for local research.

## Run from a terminal

With a Python virtual environment active, run the following commands in the project root.

    python -m pip install -r requirements.txt
    python -m pytest -q
    python -m streamlit run src/app.py --server.address localhost

## Coverage

The default dashboard compares six cities using [Knight Frank Research, India Real Estate H1 2026, NCR residential prices](https://www.knightfrank.co.in/site-assets/research/india-real-estate--office-and-residential-market-report-h1-2026.pdf#page=81). These are static historical benchmarks. The cost estimate multiplies the weighted city rate by target area, without fees, taxes or financing. Budget divided by rate gives whole square feet. The CSV export includes the inputs and source.

Only Gurugram has an included listing archive. Its undated asking prices can differ from market benchmarks. Use the navigation menu for Gurugram Explore, maps and valuation. Predictions and maps remain scoped to Gurugram.

## Add regional listings

Copy data/raw/ncr_listings.template.csv to data/raw/ncr_listings.csv. Use only authorized records, without personal data. Keep the header. Each row needs a supported City, Locality, Property Type, BHK_Count (whole number), Area (whole sq ft), Price (whole INR), Source and AsOf (YYYY-MM-DD). Refresh the dashboard to load the file. Exact duplicate rows, invalid dates and invalid values are excluded. The optional file feeds regional search only. Do not commit private files or keys.

This is a local research build. Public deployment, production authentication, live inventory and payments require separate verification.

## VS Code live preview

Clone the feature branch with Git so later commits are available.

    git clone --branch feature/delhi-ncr-markets https://github.com/amazingakhi/Akhi_Real_Estate_Intelligence.git AREI-Delhi-NCR
    cd AREI-Delhi-NCR
    code AREI-Delhi-NCR.code-workspace

On Windows, open the VS Code terminal and run the following once to set up and preview.

    .\Start-AREI.cmd

Alternatively, create .venv with python -m venv .venv and install requirements with the Python executable in that environment. Install the Python and Python Debugger extensions. With the launcher stopped, press F5 and select AREI | Delhi NCR live preview. Only run one server on port 8501.

Open http://localhost:8501 alongside src/ncr.py. Save a visible heading change to trigger a rerun. Configuration and package changes can require a restart. For local AI edits, sign into the OpenAI Codex extension and start a local task in this folder. This is separate from edits made in a mobile chat. To retrieve remote commits after saving and committing your work, run git pull --ff-only on the feature branch. If Git reports diverging changes, review both versions before merging.

## NCR map

Select NCR map under the budget inputs. Choose a marker for the city's benchmark, estimated area and remaining budget. The diagram shows relative city positions with independent horizontal and vertical scales. It does not locate individual properties or measure distances. The diagram works offline. The optional street map link opens OpenStreetMap in a separate tab.

Approximate reference points from LatLong.net for [Delhi](https://www.latlong.net/place/delhi-india-27572.html), [Gurugram](https://www.latlong.net/place/gurgaon-haryana-india-570.html), [Ghaziabad](https://www.latlong.net/place/ghaziabad-uttar-pradesh-india-13888.html), [Noida](https://www.latlong.net/place/noida-uttar-pradesh-india-2330.html), [Greater Noida](https://www.latlong.net/place/greater-noida-uttar-pradesh-india-8627.html) and Haryana Tourism for [Faridabad](https://haryanatourism.gov.in/destinations/faridabad/).
