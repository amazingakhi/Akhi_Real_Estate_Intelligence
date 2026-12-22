CREATE TABLE owner_codes (
 actor TEXT PRIMARY KEY NOT NULL,
 code TEXT NOT NULL UNIQUE,
 issued TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN principal TEXT;
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN consent_at TEXT;
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN photo_hash TEXT;
--> statement-breakpoint
CREATE INDEX owner_requests ON listings(principal,status);
--> statement-breakpoint
CREATE INDEX photo_matches ON listings(photo_hash);
