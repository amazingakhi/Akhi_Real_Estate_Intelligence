ALTER TABLE interests ADD COLUMN visit_at TEXT;
--> statement-breakpoint
ALTER TABLE interests ADD COLUMN visit_state TEXT NOT NULL DEFAULT 'None' CHECK(visit_state IN ('None','Proposed','Confirmed','Declined','Cancelled'));
