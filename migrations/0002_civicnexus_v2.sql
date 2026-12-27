ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS support_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS duplicate_of_id BIGINT REFERENCES civic_complaints(id);
ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS priority_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS escalated BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS escalation_time TIMESTAMPTZ;
ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS after_photo_key TEXT;
ALTER TABLE civic_complaints ADD COLUMN IF NOT EXISTS satisfaction_status TEXT;
ALTER TABLE civic_complaints DROP CONSTRAINT IF EXISTS civic_complaints_status_check;
ALTER TABLE civic_complaints ADD CONSTRAINT civic_complaints_status_check CHECK (status IN ('submitted','assigned','in_progress','waiting_confirmation','resolved','closed','reopened','rejected'));
ALTER TABLE civic_complaints ADD CONSTRAINT civic_complaints_satisfaction_check CHECK (satisfaction_status IS NULL OR satisfaction_status IN ('satisfied','not_satisfied'));
CREATE TABLE IF NOT EXISTS complaint_supports (
  id BIGSERIAL PRIMARY KEY,
  complaint_id BIGINT NOT NULL REFERENCES civic_complaints(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT complaint_supports_one_per_user UNIQUE (complaint_id, user_id)
);
CREATE INDEX IF NOT EXISTS civic_complaints_priority_idx ON civic_complaints(priority_score DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS civic_complaints_escalated_idx ON civic_complaints(escalated, updated_at);
UPDATE civic_complaints SET support_count=GREATEST(support_count,1), priority_score = (CASE WHEN category IN ('drainage','water') THEN 30 WHEN category IN ('roads','lighting') THEN 20 ELSE 10 END) + GREATEST(support_count,1) * 5 + GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - created_at)) / 86400)::int);