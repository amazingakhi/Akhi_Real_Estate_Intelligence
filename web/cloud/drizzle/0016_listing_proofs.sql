CREATE TABLE listing_proofs (
 listing TEXT PRIMARY KEY NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
 ticket TEXT UNIQUE NOT NULL,
 owner TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('Deed','Allotment','Other')),
 status TEXT NOT NULL CHECK(status IN ('Pending','Reviewed','Replace')),
 payload BLOB,
 submitted TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 reviewed TEXT,
 CHECK((status='Pending')=(payload IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX proof_queue ON listing_proofs(status,submitted);
