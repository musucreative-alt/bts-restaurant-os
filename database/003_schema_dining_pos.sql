-- Migration 003: Dining / POS module
-- Tables: floors, sections, tables, payment_methods, tax_config, orders, order_items, payments

-- 13. floors
CREATE TABLE IF NOT EXISTS floors (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    display_order   INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT chk_floor_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = floors.branch_id
        ) = floors.restaurant_id
);

COMMENT ON TABLE floors IS 'Physical floors within a branch.';
COMMENT ON COLUMN floors.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 14. sections -- seating zones within a floor
CREATE TABLE IF NOT EXISTS sections (
    id              BIGSERIAL PRIMARY KEY,
    floor_id        BIGINT NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    display_order   INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT chk_section_floor_branch
        CHECK (
            SELECT branch_id FROM floors f WHERE f.id = sections.floor_id
        ) = (
            SELECT branch_id FROM floors f2 WHERE f2.id = sections.floor_id
        )
);

COMMENT ON TABLE sections IS 'Sections/zones within a floor (e.g. patio, bar, main hall).';
COMMENT ON COLUMN sections.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 15. tables -- dining tables
CREATE TABLE IF NOT EXISTS tables (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    floor_id        BIGINT REFERENCES floors(id) ON DELETE SET NULL,
    section_id      BIGINT REFERENCES sections(id) ON DELETE SET NULL,
    name            VARCHAR(50) NOT NULL,                 -- e.g. 'T-12'
    capacity        INT NOT NULL DEFAULT 2,
    status          VARCHAR(20) NOT NULL DEFAULT 'free',  -- free, occupied, reserved, cleaning, maintenance
    shape           VARCHAR(20),
    position_x      NUMERIC(8,2),
    position_y      NUMERIC(8,2),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_table_name_per_branch UNIQUE (branch_id, name),
    CONSTRAINT chk_table_status CHECK (status IN ('free','occupied','reserved','cleaning','maintenance','out_of_service')),
    CONSTRAINT chk_table_capacity_positive CHECK (capacity > 0),
    CONSTRAINT chk_table_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = tables.branch_id
        ) = tables.restaurant_id
);

COMMENT ON TABLE tables IS 'Dining tables with floor/section placement and state.';
COMMENT ON COLUMN tables.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 16. payment_methods
CREATE TABLE IF NOT EXISTS payment_methods (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(80) NOT NULL,                 -- Cash, Card, UPI, Wallet, Online
    code            VARCHAR(40) NOT NULL,                 -- cash, card, upi, wallet, online
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    requires_gateway BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order      INT NOT NULL DEFAULT 0,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_payment_method_code_per_restaurant UNIQUE (restaurant_id, code)
);

COMMENT ON TABLE payment_methods IS 'Accepted payment methods per restaurant.';
COMMENT ON COLUMN payment_methods.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 17. tax_config -- GST slabs per restaurant
CREATE TABLE IF NOT EXISTS tax_config (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,                -- CGST/SGST 5%, IGST 12%, etc.
    cgst_rate       NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
    sgst_rate       NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
    igst_rate       NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
    cess_rate       NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
    applies_to      VARCHAR(20) NOT NULL DEFAULT 'all',   -- all, food, alcohol, non_veg
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    effective_from  DATE NOT NULL DEFAULT CURRENT_DATE,
    effective_to    DATE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT chk_tax_rates_non_negative
        CHECK (cgst_rate >= 0 AND sgst_rate >= 0 AND igst_rate >= 0 AND cess_rate >= 0)
);

COMMENT ON TABLE tax_config IS 'GST tax slabs configurable per restaurant.';
COMMENT ON COLUMN tax_config.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 18. orders -- POS / KDS orders
CREATE TABLE IF NOT EXISTS orders (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    order_number    VARCHAR(40) NOT NULL,                 -- human-readable KOT/BOT number
    table_id        BIGINT REFERENCES tables(id) ON DELETE SET NULL,
    customer_id     BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    waiter_id       BIGINT REFERENCES employees(id) ON DELETE SET NULL,
    order_type      VARCHAR(20) NOT NULL DEFAULT 'dine_in', -- dine_in, takeaway, delivery, online
    status          VARCHAR(30) NOT NULL DEFAULT 'pending', -- pending, confirmed, preparing, ready, served, completed, cancelled, voided
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_amount    NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payment_status  VARCHAR(20) NOT NULL DEFAULT 'unpaid', -- unpaid, partial, paid, refunded
    placed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    served_at       TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_order_number_per_branch UNIQUE (branch_id, order_number),
    CONSTRAINT chk_order_type CHECK (order_type IN ('dine_in','takeaway','delivery','online')),
    CONSTRAINT chk_order_status CHECK (status IN ('pending','confirmed','preparing','ready','served','completed','cancelled','voided')),
    CONSTRAINT chk_payment_status CHECK (payment_status IN ('unpaid','partial','paid','refunded')),
    CONSTRAINT chk_total_gte_subtotal CHECK (total_amount >= 0),
    CONSTRAINT chk_order_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = orders.branch_id
        ) = orders.restaurant_id
);

COMMENT ON TABLE orders IS 'Header of every order across dine-in, takeaway, delivery, online.';
COMMENT ON COLUMN orders.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 19. order_items -- line items within an order
CREATE TABLE IF NOT EXISTS order_items (
    id              BIGSERIAL PRIMARY KEY,
    order_id        BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id    BIGINT REFERENCES menu_items(id) ON DELETE SET NULL,
    variant_id      BIGINT REFERENCES item_variants(id) ON DELETE SET NULL,
    name_snapshot   VARCHAR(150) NOT NULL,                 -- name at time of order
    sku_snapshot    VARCHAR(50),
    quantity        NUMERIC(10,3) NOT NULL DEFAULT 1,
    unit_price      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    price_adjustment NUMERIC(12,2) NOT NULL DEFAULT 0.00,  -- variant price diff
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    line_total      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    notes           TEXT,
    kitchen_status  VARCHAR(20) NOT NULL DEFAULT 'pending',-- pending, acknowledged, preparing, ready, served
    is_veg          BOOLEAN NOT NULL DEFAULT FALSE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT chk_order_item_quantity_positive CHECK (quantity > 0),
    CONSTRAINT chk_order_item_line_total_non_negative CHECK (line_total >= 0)
);

COMMENT ON TABLE order_items IS 'Line items of an order with price/tax snapshots.';
COMMENT ON COLUMN order_items.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 20. order_item_addons -- addons selected for an order item
CREATE TABLE IF NOT EXISTS order_item_addons (
    id              BIGSERIAL PRIMARY KEY,
    order_item_id   BIGINT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    addon_id        BIGINT NOT NULL REFERENCES item_addons(id) ON DELETE CASCADE,
    quantity        INT NOT NULL DEFAULT 1,
    unit_price      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    line_total      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_order_item_addon UNIQUE (order_item_id, addon_id)
);

COMMENT ON TABLE order_item_addons IS 'Addons attached to a specific order item.';

-- 21. payments
CREATE TABLE IF NOT EXISTS payments (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    order_id        BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    payment_method_id BIGINT NOT NULL REFERENCES payment_methods(id),
    amount          NUMERIC(12,2) NOT NULL,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    transaction_ref VARCHAR(100),                         -- gateway / UPI ref
    status          VARCHAR(20) NOT NULL DEFAULT 'completed', -- pending, completed, failed, refunded
    paid_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_payment_amount_positive CHECK (amount > 0),
    CONSTRAINT chk_payment_status CHECK (status IN ('pending','completed','failed','refunded')),
    CONSTRAINT chk_payment_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = payments.branch_id
        ) = payments.restaurant_id
);

COMMENT ON TABLE payments IS 'Payment transactions linked to orders.';
COMMENT ON COLUMN payments.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_floors_branch ON floors(branch_id);
CREATE INDEX IF NOT EXISTS idx_floors_restaurant ON floors(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_sections_floor ON sections(floor_id);
CREATE INDEX IF NOT EXISTS idx_tables_branch ON tables(branch_id);
CREATE INDEX IF NOT EXISTS idx_tables_status ON tables(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_payment_methods_restaurant ON payment_methods(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_tax_config_restaurant ON tax_config(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_branch ON orders(branch_id);
CREATE INDEX IF NOT EXISTS idx_orders_table ON orders(table_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_menu_item ON order_items(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_order_items_kitchen_status ON order_items(kitchen_status);
CREATE INDEX IF NOT EXISTS idx_order_item_addons_order_item ON order_item_addons(order_item_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_restaurant ON payments(restaurant_id);
