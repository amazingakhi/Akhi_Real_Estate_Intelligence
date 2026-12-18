# AREI browser edition

With the project requirements installed, run `python web/preview.py` from the repository root and open http://127.0.0.1:8080. The full Streamlit app still starts separately via Start-AREI.cmd.

The browser edition reads a generated data.json. The preview checks for changes to the Gurugram CSV and optional authorized data/raw/ncr_listings.csv each time the page requests data. Refresh the tab after changing a CSV. Invalid regional input leaves the previous snapshot in place during a running session. No external source is connected.

Run `python web/export.py` to build a static snapshot in web/dist. Check data rights and remove personal information before publishing. The optional feed must contain only records approved for the intended audience. Changes to the local preview do not update a hosted snapshot until redeployment. Do not commit generated data.json.

Markets uses historical rates. Listings and browser-local saved records do not confirm availability. Payments and the admin console are disabled.

## Broker desk and sign-in

The private hosted version uses ChatGPT sign-in and a D1 binding named DB. Site access is controlled separately by the owner. The server selects a desk by the authenticated visitor ID. Only deploy the handler behind Sites dispatch, which supplies trusted identity headers.

Use Broker and check the displayed account. If you used Phase 3, open the same browser and import your records before creating a new property. Confirm the upload only for your own records. Import is offered for an empty inventory and leaves the device copy intact. New online edits sync on Save. Use Refresh on another device. If a stale update is rejected, keep a copy of your draft and reload before reapplying it. Hide desk hides the panel. Use Sign out to end access on a shared computer.

The Python preview at 127.0.0.1 port 8080 uses local storage only. The cloud directory mirrors the API handler, schema migration and tests. The deployed Vinext build and hosting configuration live in the separate Sites source repository. No live records or credentials belong in GitHub.

Run the isolated service tests with Node 24 from the project root.

```sh
node web/cloud/app/api/desk/service.test.mjs
```
