CREATE TABLE broker_applications (
 actor TEXT PRIMARY KEY NOT NULL,
 ticket TEXT UNIQUE NOT NULL,
 agency TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Pending','Broker','Declined','Suspended')),
 requested TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
