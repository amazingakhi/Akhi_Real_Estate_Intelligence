ALTER TABLE listings ADD COLUMN representation TEXT CHECK(representation IN ('Owner','Broker'));
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN brokerage_bps INTEGER NOT NULL DEFAULT 0 CHECK(brokerage_bps BETWEEN 0 AND 1000);
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN brokerage_from TEXT CHECK(brokerage_from IN ('Owner','Buyer'));
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN representation TEXT;
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN brokerage_bps INTEGER;
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN brokerage_from TEXT;
--> statement-breakpoint
ALTER TABLE sale_reports ADD COLUMN brokerage_paise INTEGER;
