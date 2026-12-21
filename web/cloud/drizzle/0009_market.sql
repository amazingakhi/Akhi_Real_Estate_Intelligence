ALTER TABLE listings ADD COLUMN direct INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE interests ADD COLUMN reported_price INTEGER;
--> statement-breakpoint
CREATE TABLE market_chat(
 seq INTEGER PRIMARY KEY,
 enquiry TEXT NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
 buyer_side INTEGER NOT NULL,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 400),
 posted TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX market_chat_thread ON market_chat(enquiry,seq);
--> statement-breakpoint
CREATE TABLE sale_reports(
 listing TEXT PRIMARY KEY,
 seller TEXT NOT NULL,
 buyer TEXT NOT NULL,
 price INTEGER NOT NULL,
 recorded TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
