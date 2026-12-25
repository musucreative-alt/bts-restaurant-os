-- Migration 005: Procurement module
-- Tables: suppliers, purchase_orders, purchase_order_items, purchase_invoices

-- 31. suppliers
CREATE TABLE IF NOT EXISTS suppliers (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    contact_person  VARCHAR(100),
    phone           VARCHAR(30),
    email           VARCHAR(150),
    gst_number      VARCHAR(20),
    address_line1   VARCHAR(200),
    address_line2   VARCHAR(200),
    city            VARCHAR(100),
    state           VARCHAR(100),
    postal_code     VARCHAR(20),
    country         CHAR(2) NOT NULL DEFAULT 'IN',
    payment_terms   VARCHAR(40),                          -- e.g. 'Net 15', 'Net 30'
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

COMMENT ON TABLE suppliers IS 'Vendors supplying inventory items to a restaurant.';
COMMENT ON COLUMN suppliers.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 32. purchase_orders
CREATE TABLE IF NOT EXISTS purchase_orders (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    supplier_id     BIGINT NOT NULL REFERENCES suppliers(id),
    po_number       VARCHAR(40) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'draft', -- draft, submitted, partial, received, cancelled
    order_date      DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_date   DATE,
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_amount    NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    created_by      BIGINT REFERENCES employees(id),
    received_at     TIMESTAMPTZ,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_po_number_per_restaurant UNIQUE (restaurant_id, po_number),
    CONSTRAINT chk_po_status CHECK (status IN ('draft','submitted','partial','received','cancelled')),
    CONSTRAINT chk_po_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = purchase_orders.branch_id
        ) = purchase_orders.restaurant_id,
    CONSTRAINT chk_po_supplier_restaurant
        CHECK (
            SELECT restaurant_id FROM suppliers s WHERE s.id = purchase_orders.supplier_id
        ) = purchase_orders.restaurant_id
);

COMMENT ON TABLE purchase_orders IS 'Purchase orders raised to suppliers.';
COMMENT ON COLUMN purchase_orders.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 33. purchase_order_items
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id              BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    inventory_item_id BIGINT REFERENCES inventory_items(id),
    name_snapshot   VARCHAR(150) NOT NULL,
    sku_snapshot    VARCHAR(50),
    quantity        NUMERIC(12,3) NOT NULL,
    unit            VARCHAR(30) NOT NULL,
    unit_price      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    line_total      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    received_qty    NUMERIC(12,3) NOT NULL DEFAULT 0,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_po_item_qty_positive CHECK (quantity > 0),
    CONSTRAINT chk_po_item_received_lte_ordered CHECK (received_qty <= quantity)
);

COMMENT ON TABLE purchase_order_items IS 'Line items within a purchase order.';

-- 34. purchase_invoices -- supplier invoices received against POs
CREATE TABLE IF NOT EXISTS purchase_invoices (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    supplier_id     BIGINT NOT NULL REFERENCES suppliers(id),
    purchase_order_id BIGINT REFERENCES purchase_orders(id),
    invoice_number  VARCHAR(60) NOT NULL,
    invoice_date    DATE NOT NULL DEFAULT CURRENT_DATE,
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_amount    NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    status          VARCHAR(20) NOT NULL DEFAULT 'open',  -- open, paid, disputed, cancelled
    due_date        DATE,
    paid_at         TIMESTAMPTZ,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_invoice_number_per_supplier UNIQUE (supplier_id, invoice_number),
    CONSTRAINT chk_invoice_status CHECK (status IN ('open','paid','disputed','cancelled')),
    CONSTRAINT chk_invoice_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = purchase_invoices.branch_id
        ) = purchase_invoices.restaurant_id,
    CONSTRAINT chk_invoice_supplier_restaurant
        CHECK (
            SELECT restaurant_id FROM suppliers s WHERE s.id = purchase_invoices.supplier_id
        ) = purchase_invoices.restaurant_id
);

COMMENT ON TABLE purchase_invoices IS 'Supplier invoices to be paid (accounts payable).';
COMMENT ON COLUMN purchase_invoices.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_suppliers_restaurant ON suppliers(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_restaurant ON purchase_orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_branch ON purchase_orders(branch_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_po ON purchase_order_items(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_item ON purchase_order_items(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_restaurant ON purchase_invoices(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_supplier ON purchase_invoices(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_status ON purchase_invoices(status);
