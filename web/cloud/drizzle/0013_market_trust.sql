CREATE TABLE broker_reviews (
 listing TEXT PRIMARY KEY REFERENCES sale_reports(listing),
 broker TEXT NOT NULL,
 stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
 feedback TEXT NOT NULL,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX broker_ratings ON broker_reviews(broker,stars);
--> statement-breakpoint
CREATE TABLE listing_flags (
 ticket TEXT PRIMARY KEY,
 listing TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
 reporter TEXT NOT NULL,
 reason TEXT NOT NULL,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 dismissed TEXT,
 UNIQUE(listing,reporter)
);
--> statement-breakpoint
CREATE INDEX open_flags ON listing_flags(dismissed,listing);
--> statement-breakpoint
ALTER TABLE interests ADD COLUMN buyer_seen INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE interests ADD COLUMN seller_seen INTEGER NOT NULL DEFAULT 0;
