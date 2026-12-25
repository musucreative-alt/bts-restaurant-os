-- Migration 004: Inventory / recipe module
-- Tables: inventory_items, stock_levels, stock_adjustments, stock_transfers, wastage,
--         batches, recipes, recipe_ingredients

-- 22. inventory_items -- SKUs tracked in stock (raw materials + finished goods)
CREATE TABLE IF NOT EXISTS inventory_items (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT REFERENCES branches(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    sku             VARCHAR(50) NOT NULL,
    unit            VARCHAR(30) NOT NULL DEFAULT 'pcs',   -- pcs, kg, gm, litre, ml
    category        VARCHAR(60),                          -- dairy, produce, grocery, beverage, packaging
    par_level       NUMERIC(12,3) NOT NULL DEFAULT 0,     -- reorder point
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_inventory_item_sku_per_branch UNIQUE (restaurant_id, branch_id, sku),
    CONSTRAINT chk_inventory_item_branch_restaurant
        CHECK (branch_id IS NULL OR (
            SELECT restaurant_id FROM branches b WHERE b.id = inventory_items.branch_id
        ) = inventory_items.restaurant_id)
);

COMMENT ON TABLE inventory_items IS 'Stock-keeping units tracked per branch.';
COMMENT ON COLUMN inventory_items.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 23. stock_levels -- current on-hand quantity per branch
CREATE TABLE IF NOT EXISTS stock_levels (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    quantity_on_hand NUMERIC(12,3) NOT NULL DEFAULT 0,
    reserved_quantity NUMERIC(12,3) NOT NULL DEFAULT 0,   -- committed to open orders
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_stock_level_item_branch UNIQUE (restaurant_id, branch_id, inventory_item_id),
    CONSTRAINT chk_stock_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = stock_levels.branch_id
        ) = stock_levels.restaurant_id,
    CONSTRAINT chk_stock_item_branch
        CHECK (
            SELECT restaurant_id FROM inventory_items i WHERE i.id = stock_levels.inventory_item_id
        ) = stock_levels.restaurant_id,
    CONSTRAINT chk_quantity_non_negative CHECK (quantity_on_hand >= 0 AND reserved_quantity >= 0)
);

COMMENT ON TABLE stock_levels IS 'Current stock snapshot per item per branch.';
COMMENT ON COLUMN stock_levels.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 24. stock_adjustments -- manual stock corrections (counts, spoilage found, etc.)
CREATE TABLE IF NOT EXISTS stock_adjustments (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id),
    adjustment_type VARCHAR(20) NOT NULL,                  -- count_correction, receipt, issue, transfer_in, transfer_out
    quantity_delta  NUMERIC(12,3) NOT NULL,                -- positive or negative
    reason          VARCHAR(200),
    reference_type  VARCHAR(40),                           -- purchase_order, wastage, recipe, transfer
    reference_id    BIGINT,
    adjusted_by     BIGINT REFERENCES employees(id),
    adjusted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_stock_adjustment_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = stock_adjustments.branch_id
        ) = stock_adjustments.restaurant_id
);

COMMENT ON TABLE stock_adjustments IS 'Every stock mutation with delta and reason.';
COMMENT ON COLUMN stock_adjustments.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 25. stock_transfers -- movement of stock between branches
CREATE TABLE IF NOT EXISTS stock_transfers (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    from_branch_id  BIGINT NOT NULL REFERENCES branches(id),
    to_branch_id    BIGINT NOT NULL REFERENCES branches(id),
    status          VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, in_transit, completed, cancelled
    transferred_at  TIMESTAMPTZ,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_transfer_diff_branches CHECK (from_branch_id <> to_branch_id),
    CONSTRAINT chk_transfer_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = stock_transfers.from_branch_id
        ) = stock_transfers.restaurant_id
        AND (
            SELECT restaurant_id FROM branches b WHERE b.id = stock_transfers.to_branch_id
        ) = stock_transfers.restaurant_id,
    CONSTRAINT chk_transfer_status CHECK (status IN ('pending','in_transit','completed','cancelled'))
);

COMMENT ON TABLE stock_transfers IS 'Inter-branch stock movements.';
COMMENT ON COLUMN stock_transfers.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 26. stock_transfer_items -- line items within a transfer
CREATE TABLE IF NOT EXISTS stock_transfer_items (
    id              BIGSERIAL PRIMARY KEY,
    transfer_id     BIGINT NOT NULL REFERENCES stock_transfers(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id),
    quantity        NUMERIC(12,3) NOT NULL,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_transfer_item_qty_positive CHECK (quantity > 0)
);

COMMENT ON TABLE stock_transfer_items IS 'Items being moved in a transfer.';

-- 27. wastage -- recorded spoilage / waste
CREATE TABLE IF NOT EXISTS wastage (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id),
    quantity        NUMERIC(12,3) NOT NULL,
    reason          VARCHAR(200),
    recorded_by     BIGINT REFERENCES employees(id),
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_wastage_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = wastage.branch_id
        ) = wastage.restaurant_id,
    CONSTRAINT chk_wastage_qty_positive CHECK (quantity > 0)
);

COMMENT ON TABLE wastage IS 'Recorded inventory waste / spoilage.';
COMMENT ON COLUMN wastage.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 28. batches -- production / receipt batches with expiry for FIFO
CREATE TABLE IF NOT EXISTS batches (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id),
    batch_number    VARCHAR(60) NOT NULL,
    quantity        NUMERIC(12,3) NOT NULL,
    expiry_date     DATE,
    received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_batch_number_per_item UNIQUE (inventory_item_id, batch_number),
    CONSTRAINT chk_batch_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = batches.branch_id
        ) = batches.restaurant_id,
    CONSTRAINT chk_batch_qty_positive CHECK (quantity > 0)
);

COMMENT ON TABLE batches IS 'Batch/lot tracking with expiry for FIFO deduction.';
COMMENT ON COLUMN batches.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 29. recipes -- bill of materials linking a menu item to inventory items
CREATE TABLE IF NOT EXISTS recipes (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    menu_item_id    BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    yield_quantity  NUMERIC(10,3) NOT NULL DEFAULT 1,     -- how many menu items this recipe produces
    yield_unit      VARCHAR(30) NOT NULL DEFAULT 'pcs',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_recipe_menu_item UNIQUE (menu_item_id),
    CONSTRAINT chk_recipe_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM menu_items m WHERE m.id = recipes.menu_item_id
        ) = recipes.restaurant_id,
    CONSTRAINT chk_recipe_yield_positive CHECK (yield_quantity > 0)
);

COMMENT ON TABLE recipes IS 'One recipe per menu item; lists inventory ingredients needed.';
COMMENT ON COLUMN recipes.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 30. recipe_ingredients -- ingredients consumed per recipe
CREATE TABLE IF NOT EXISTS recipe_ingredients (
    id              BIGSERIAL PRIMARY KEY,
    recipe_id       BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id),
    quantity        NUMERIC(12,3) NOT NULL,               -- quantity per yield unit
    unit            VARCHAR(30) NOT NULL,
    wastage_pct     NUMERIC(5,2) NOT NULL DEFAULT 0.00,   -- expected waste %
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_recipe_ingredient UNIQUE (recipe_id, inventory_item_id),
    CONSTRAINT chk_recipe_ingredient_qty_positive CHECK (quantity > 0)
);

COMMENT ON TABLE recipe_ingredients IS 'Ingredients and quantities consumed to produce one menu item.';
COMMENT ON COLUMN recipe_ingredients.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inventory_items_restaurant ON inventory_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_branch ON inventory_items(branch_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_branch_item ON stock_levels(branch_id, inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_branch ON stock_adjustments(branch_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_item ON stock_adjustments(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_reference ON stock_adjustments(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfers_restaurant ON stock_transfers(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfer_items_transfer ON stock_transfer_items(transfer_id);
CREATE INDEX IF NOT EXISTS idx_wastage_branch ON wastage(branch_id);
CREATE INDEX IF NOT EXISTS idx_wastage_item ON wastage(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_batches_item_branch ON batches(inventory_item_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_recipes_menu_item ON recipes(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
