-- Migration 001: Multi-tenancy foundation
-- Tables: restaurants, branches, users, roles, permissions, user_role_assignments
-- Every transactional table carries restaurant_id (and branch_id where applicable)
-- for row-level security / data isolation across tenants.

SET search_path TO public;

-- 1. restaurants -- top-level tenant
CREATE TABLE IF NOT EXISTS restaurants (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL UNIQUE,
    trading_name    VARCHAR(100),
    gst_number      VARCHAR(20),
    pan_number      VARCHAR(20),
    currency        CHAR(3) NOT NULL DEFAULT 'INR',
    timezone        VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
    address_line1   VARCHAR(200),
    address_line2   VARCHAR(200),
    city            VARCHAR(100),
    state           VARCHAR(100),
    postal_code     VARCHAR(20),
    country         CHAR(2) NOT NULL DEFAULT 'IN',
    phone           VARCHAR(30),
    email           VARCHAR(150),
    logo_url        TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

COMMENT ON TABLE restaurants IS 'Top-level tenant. One restaurant can have many branches.';
COMMENT ON COLUMN restaurants.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 2. branches -- physical outlets under a restaurant
CREATE TABLE IF NOT EXISTS branches (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    code            VARCHAR(20) NOT NULL,
    address_line1   VARCHAR(200),
    address_line2   VARCHAR(200),
    city            VARCHAR(100),
    state           VARCHAR(100),
    postal_code     VARCHAR(20),
    country         CHAR(2) NOT NULL DEFAULT 'IN',
    phone           VARCHAR(30),
    email           VARCHAR(150),
    timezone        VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_branch_code_per_restaurant UNIQUE (restaurant_id, code)
);

COMMENT ON TABLE branches IS 'A physical outlet / store belonging to a restaurant.';
COMMENT ON COLUMN branches.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 3. users -- platform users (staff, managers, admins)
CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    phone           VARCHAR(30),
    avatar_url      TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_users_email UNIQUE (email)
);

COMMENT ON TABLE users IS 'Global platform users. Tenant access is granted via user_role_assignments.';
COMMENT ON COLUMN users.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 4. roles -- named role definitions scoped to a restaurant (or global if restaurant_id IS NULL)
CREATE TABLE IF NOT EXISTS roles (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(80) NOT NULL,            -- e.g. 'admin', 'manager', 'cashier', 'kds_operator'
    key             VARCHAR(80) NOT NULL,            -- machine name e.g. 'branch_admin'
    description     TEXT,
    is_system       BOOLEAN NOT NULL DEFAULT FALSE,  -- system roles cannot be deleted
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_role_key_per_restaurant UNIQUE (restaurant_id, key)
);

COMMENT ON TABLE roles IS 'Role definitions. NULL restaurant_id means a global/platform role.';
COMMENT ON COLUMN roles.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 5. permissions -- atomic permissions
CREATE TABLE IF NOT EXISTS permissions (
    id          BIGSERIAL PRIMARY KEY,
    key         VARCHAR(100) NOT NULL UNIQUE,        -- e.g. 'menu:create', 'order:void'
    name        VARCHAR(150) NOT NULL,
    description TEXT,
    module      VARCHAR(60) NOT NULL,                -- e.g. 'menu', 'orders', 'inventory'
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    version     INT NOT NULL DEFAULT 1,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE permissions IS 'Atomic permissions keyed by module:action.';

-- 6. role_permissions -- many-to-many roles <-> permissions
CREATE TABLE IF NOT EXISTS role_permissions (
    id            BIGSERIAL PRIMARY KEY,
    role_id       BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by    BIGINT REFERENCES users(id),
    version       INT NOT NULL DEFAULT 1,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_role_permission UNIQUE (role_id, permission_id)
);

COMMENT ON TABLE role_permissions IS 'Assigns permissions to roles.';

-- 7. user_role_assignments -- links a user to roles within a restaurant / branch scope
CREATE TABLE IF NOT EXISTS user_role_assignments (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id          BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    restaurant_id    BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id        BIGINT REFERENCES branches(id) ON DELETE CASCADE,
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    assigned_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    assigned_by      BIGINT REFERENCES users(id),
    version          INT NOT NULL DEFAULT 1,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_role_scope UNIQUE (user_id, role_id, restaurant_id, branch_id)
);

COMMENT ON TABLE user_role_assignments IS 'Grants a user a role within a restaurant, optionally scoped to one branch.';
COMMENT ON COLUMN user_role_assignments.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes for multi-tenant lookups
CREATE INDEX IF NOT EXISTS idx_branches_restaurant ON branches(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_branches_active ON branches(is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_roles_restaurant ON roles(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_user_role_assignments_user ON user_role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_role_assignments_restaurant ON user_role_assignments(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_user_role_assignments_branch ON user_role_assignments(branch_id);
CREATE INDEX IF NOT EXISTS idx_users_email_active ON users(email) WHERE is_active AND deleted_at IS NULL;
