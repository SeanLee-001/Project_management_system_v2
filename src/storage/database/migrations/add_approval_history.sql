CREATE TABLE IF NOT EXISTS approval_history (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id VARCHAR(36) NOT NULL REFERENCES approval_requests(id) ON DELETE CASCADE,
  step VARCHAR(50) NOT NULL,
  approver_id VARCHAR(36) NOT NULL,
  approver_name VARCHAR(255) NOT NULL,
  action VARCHAR(50) NOT NULL,
  action_note TEXT,
  action_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS approval_history_request_id_idx ON approval_history(request_id);
CREATE INDEX IF NOT EXISTS approval_history_approver_id_idx ON approval_history(approver_id);
