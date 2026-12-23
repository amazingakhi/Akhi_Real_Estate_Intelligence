CREATE TABLE test_checkouts (
 seq INTEGER PRIMARY KEY,
 reference TEXT NOT NULL UNIQUE,
 listing TEXT NOT NULL REFERENCES sale_reports(listing),
 outcome TEXT NOT NULL CHECK(outcome IN ('Success','Failed','Cancelled')),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE UNIQUE INDEX test_success_once ON test_checkouts(listing) WHERE outcome='Success';
--> statement-breakpoint
CREATE INDEX checkout_history ON test_checkouts(listing,seq);
