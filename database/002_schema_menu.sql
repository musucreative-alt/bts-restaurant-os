-- Migration 002: Menu module
-- Tables: menu_categories, menu_items, item_variants, item_addons

-- 8. menu_categories
CREATE TABLE IF NOT EXISTS menu_categories (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT REFERENCES branches(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    slug            VARCHAR(100),
    description     TEXT,
    sort_order      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_menu_category_slug_per_restaurant UNIQUE (restaurant_id, slug),
    CONSTRAINT chk_category_branch_restaurant
        CHECK (branch_id IS NULL OR (
            SELECT restaurant_id FROM branches b WHERE b.id = menu_categories.branch_id
        ) = menu_categories.restaurant_id)
);

COMMENT ON TABLE menu_categories IS 'Categories for grouping menu items, scoped to restaurant (or branch).';
COMMENT ON COLUMN menu_categories.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 9. menu_items
CREATE TABLE IF NOT EXISTS menu_items (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT REFERENCES branches(id) ON DELETE CASCADE,
    category_id     BIGINT REFERENCES menu_categories(id) ON DELETE SET NULL,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    sku             VARCHAR(50),
    base_price      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_rate        NUMERIC(5,4) NOT NULL DEFAULT 0.0000,   -- GST rate override (e.g. 0.0500 = 5%)
    is_veg          BOOLEAN NOT NULL DEFAULT FALSE,
    is_veg_flag     BOOLEAN NOT NULL DEFAULT FALSE,
    is_available    BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order      INT NOT NULL DEFAULT 0,
    kitchen_tag     VARCHAR(60),                            -- e.g. 'hot', 'cold', 'bakery'
    preparation_min INT NOT NULL DEFAULT 0,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_menu_item_sku_per_restaurant UNIQUE (restaurant_id, sku),
    CONSTRAINT chk_item_branch_restaurant
        CHECK (branch_id IS NULL OR (
            SELECT restaurant_id FROM branches b WHERE b.id = menu_items.branch_id
        ) = menu_items.restaurant_id),
    CONSTRAINT chk_item_category_restaurant
        CHECK (category_id IS NULL OR (
            SELECT restaurant_id FROM menu_categories c WHERE c.id = menu_items.category_id
        ) = menu_items.restaurant_id),
    CONSTRAINT chk_base_price_non_negative CHECK (base_price >= 0)
);

COMMENT ON TABLE menu_items IS 'Sellable items. branch_id NULL means available at all branches.';
COMMENT ON COLUMN menu_items.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 10. item_variants -- e.g. size (Small/Medium/Large), spice level
CREATE TABLE IF NOT EXISTS item_variants (
    id              BIGSERIAL PRIMARY KEY,
    menu_item_id    BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,                  -- e.g. 'Size', 'Spice Level'
    option_name     VARCHAR(100) NOT NULL,                  -- e.g. 'Medium', 'Extra Spicy'
    price_adjustment NUMERIC(12,2) NOT NULL DEFAULT 0.0000,
    sort_order      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_variant_option_per_item UNIQUE (menu_item_id, option_name)
);

COMMENT ON TABLE item_variants IS 'Modifier groups / variant options for a menu item.';
COMMENT ON COLUMN item_variants.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 11. item_addons -- optional extras (cheese, extra patty, etc.)
CREATE TABLE IF NOT EXISTS item_addons (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    price           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tax_rate        NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

COMMENT ON TABLE item_addons IS 'Optional add-on items that can be attached to order items.';
COMMENT ON COLUMN item_addons.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 12. menu_item_addons -- many-to-many menu_items <-> item_addons
CREATE TABLE IF NOT EXISTS menu_item_addons (
    id              BIGSERIAL PRIMARY KEY,
    menu_item_id    BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    addon_id        BIGINT NOT NULL REFERENCES item_addons(id) ON DELETE CASCADE,
    is_required     BOOLEAN NOT NULL DEFAULT FALSE,
    min_qty         INT NOT NULL DEFAULT 0,
    max_qty         INT NOT NULL DEFAULT 0,
    sort_order      INT NOT NULL DEFAULT 0,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_menu_item_addon UNIQUE (menu_item_id, addon_id),
    CONSTRAINT chk_addon_qty_range CHECK (min_qty <= max_qty OR max_qty = 0)
);

COMMENT ON TABLE menu_item_addons IS 'Links addons to menu items with qty constraints.';
COMMENT ON COLUMN menu_item_addons.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_menu_categories_restaurant ON menu_categories(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_categories_branch ON menu_categories(branch_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_branch ON menu_items(branch_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_available ON menu_items(is_available) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_item_variants_menu_item ON item_variants(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_item_addons_restaurant ON item_addons(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_item_addons_item ON menu_item_addons(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_menu_item_addons_addon ON menu_item_addons(addon_id);
