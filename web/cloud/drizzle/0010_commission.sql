CREATE TABLE commission_policy(
 id INTEGER PRIMARY KEY CHECK(id=1),
 bps INTEGER NOT NULL CHECK(bps BETWEEN 0 AND 1000),
 revision INTEGER NOT NULL
);
--> statement-breakpoint
ALTER TABLE interests ADD COLUMN fee_bps INTEGER;
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN fee_bps INTEGER;
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN fee_paise INTEGER;
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN test_paid_at TEXT;
