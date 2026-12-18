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
