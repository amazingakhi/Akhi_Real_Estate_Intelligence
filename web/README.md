# AREI browser edition

With the project requirements installed, run `python web/preview.py` from the repository root and open http://127.0.0.1:8080. The full Streamlit app still starts separately via Start-AREI.cmd.

The browser edition reads a generated data.json. The preview checks for changes to the Gurugram CSV and optional authorized data/raw/ncr_listings.csv each time the page requests data. Refresh the tab after changing a CSV. Invalid regional input leaves the previous snapshot in place during a running session. No external source is connected.

Run `python web/export.py` to build a static snapshot in web/dist. Check data rights and remove personal information before publishing. The optional feed must contain only records approved for the intended audience. Changes to the local preview do not update a hosted snapshot until redeployment. Do not commit generated data.json.

Markets uses historical rates. Listings and browser-local saved records do not confirm availability. The web version intentionally excludes account management, payments and the admin console.
