-- Migration 008: Audit module
-- Tables: audit_logs

-- 42. audit_logs -- immutable change log for compliance and conflict tracing
CREATE TABLE IF NOT EXISTS audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT REFERENCES restaurants(id) ON DELETE SET NULL,
    branch_id       BIGINT REFERENCES branches(id) ON DELETE SET NULL,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    employee_id     BIGINT REFERENCES employees(id) ON DELETE SET NULL,
    table_name      VARCHAR(80) NOT NULL,
    record_id       BIGINT NOT NULL,
    action          VARCHAR(20) NOT NULL,                 -- insert, update, delete
    old_values      JSONB,
    new_values      JSONB,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_audit_action CHECK (action IN ('insert','update','delete')),
    CONSTRAINT chk_audit_branch_restaurant
        CHECK (branch_id IS NULL OR (
            SELECT restaurant_id FROM branches b WHERE b.id = audit_logs.branch_id
        ) = audit_logs.restaurant_id)
);

COMMENT ON TABLE audit_logs IS 'Append-only audit trail of changes to business tables.';
COMMENT ON COLUMN audit_logs.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_restaurant ON audit_logs(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_branch ON audit_logs(branch_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_changed_at ON audit_logs(changed_at);
