CREATE TABLE listings (
 id TEXT PRIMARY KEY NOT NULL,
 broker TEXT NOT NULL,
 home TEXT NOT NULL,
 snapshot TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Pending','Approved','Declined')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(broker,home)
);
