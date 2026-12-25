-- Migration 006: Staff / CRM module
-- Tables: customers, loyalty_points, employees, shifts, attendance

-- 35. customers -- guest profiles across the restaurant brand
CREATE TABLE IF NOT EXISTS customers (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    phone           VARCHAR(30) NOT NULL,
    email           VARCHAR(150),
    address_line1   VARCHAR(200),
    address_line2   VARCHAR(200),
    city            VARCHAR(100),
    state           VARCHAR(100),
    postal_code     VARCHAR(20),
    dob             DATE,
    anniversary     DATE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_customer_phone_per_restaurant UNIQUE (restaurant_id, phone)
);

COMMENT ON TABLE customers IS 'Guest/loyalty customer profiles.';
COMMENT ON COLUMN customers.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 36. loyalty_points -- points earned / redeemed per customer
CREATE TABLE IF NOT EXISTS loyalty_points (
    id              BIGSERIAL PRIMARY KEY,
    customer_id     BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    points          INT NOT NULL DEFAULT 0,               -- running balance
    transaction_type VARCHAR(20) NOT NULL,                -- earn, redeem, expiry, adjustment
    order_id        BIGINT REFERENCES orders(id),
    points_change   INT NOT NULL,
    expires_at      DATE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_loyalty_restaurant_match
        CHECK (
            SELECT restaurant_id FROM customers c WHERE c.id = loyalty_points.customer_id
        ) = loyalty_points.restaurant_id
);

COMMENT ON TABLE loyalty_points IS 'Ledger of loyalty points earned and redeemed.';

-- 37. employees -- staff records (distinct from platform users)
CREATE TABLE IF NOT EXISTS employees (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    employee_code   VARCHAR(30) NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    phone           VARCHAR(30),
    email           VARCHAR(150),
    designation     VARCHAR(80),                          -- cashier, chef, waiter, manager
    department      VARCHAR(60),
    base_salary     NUMERIC(12,2),
    join_date       DATE NOT NULL,
    relieving_date  DATE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_employee_code_per_branch UNIQUE (restaurant_id, branch_id, employee_code),
    CONSTRAINT chk_employee_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = employees.branch_id
        ) = employees.restaurant_id
);

COMMENT ON TABLE employees IS 'Staff employed at a branch. Links to platform users for login.';
COMMENT ON COLUMN employees.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 38. shifts -- scheduled / worked shifts
CREATE TABLE IF NOT EXISTS shifts (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    employee_id     BIGINT NOT NULL REFERENCES employees(id),
    shift_date      DATE NOT NULL,
    shift_type      VARCHAR(20) NOT NULL DEFAULT 'regular', -- regular, overtime, leave
    start_time      TIMESTAMPTZ,
    end_time        TIMESTAMPTZ,
    break_minutes   INT NOT NULL DEFAULT 0,
    status          VARCHAR(20) NOT NULL DEFAULT 'scheduled', -- scheduled, clocked_in, completed, cancelled, no_show
    notes           TEXT,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_shift_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = shifts.branch_id
        ) = shifts.restaurant_id,
    CONSTRAINT chk_shift_status CHECK (status IN ('scheduled','clocked_in','completed','cancelled','no_show'))
);

COMMENT ON TABLE shifts IS 'Staff shift scheduling and timekeeping.';

-- 39. attendance -- clock-in / clock-out records
CREATE TABLE IF NOT EXISTS attendance (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    employee_id     BIGINT NOT NULL REFERENCES employees(id),
    shift_id        BIGINT REFERENCES shifts(id),
    clock_in        TIMESTAMPTZ,
    clock_out       TIMESTAMPTZ,
    worked_minutes  INT,
    overtime_minutes INT NOT NULL DEFAULT 0,
    late_minutes    INT NOT NULL DEFAULT 0,
    status          VARCHAR(20) NOT NULL DEFAULT 'present', -- present, absent, late, half_day
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_attendance_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = attendance.branch_id
        ) = attendance.restaurant_id,
    CONSTRAINT chk_attendance_status CHECK (status IN ('present','absent','late','half_day'))
);

COMMENT ON TABLE attendance IS 'Daily clock-in/out attendance records.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_customers_restaurant ON customers(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_customer ON loyalty_points(customer_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_restaurant ON loyalty_points(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_employees_restaurant ON employees(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_employees_branch ON employees(branch_id);
CREATE INDEX IF NOT EXISTS idx_employees_user ON employees(user_id);
CREATE INDEX IF NOT EXISTS idx_shifts_branch ON shifts(branch_id);
CREATE INDEX IF NOT EXISTS idx_shifts_employee ON shifts(employee_id);
CREATE INDEX IF NOT EXISTS idx_shifts_date ON shifts(shift_date);
CREATE INDEX IF NOT EXISTS idx_attendance_branch ON attendance(branch_id);
CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_shift ON attendance(shift_id);
