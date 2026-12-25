-- Migration 007: Delivery module
-- Tables: delivery_zones, delivery_partners

-- 40. delivery_zones -- geographic zones with delivery fee and radius
CREATE TABLE IF NOT EXISTS delivery_zones (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    branch_id       BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    pincodes        TEXT[],                              -- array of pincodes covered
    delivery_fee    NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    min_order_value NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    max_distance_km NUMERIC(6,2),                        -- max delivery distance
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT chk_zone_branch_restaurant
        CHECK (
            SELECT restaurant_id FROM branches b WHERE b.id = delivery_zones.branch_id
        ) = delivery_zones.restaurant_id
);

COMMENT ON TABLE delivery_zones IS 'Delivery coverage zones with fees and minimums.';
COMMENT ON COLUMN delivery_zones.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- 41. delivery_partners -- third-party or own delivery fleet
CREATE TABLE IF NOT EXISTS delivery_partners (
    id              BIGSERIAL PRIMARY KEY,
    restaurant_id   BIGINT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    phone           VARCHAR(30) NOT NULL,
    email           VARCHAR(150),
    vehicle_type    VARCHAR(40),                         -- bike, scooter, bicycle, car
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    is_available    BOOLEAN NOT NULL DEFAULT TRUE,
    version         INT NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

COMMENT ON TABLE delivery_partners IS 'Delivery personnel (own fleet or 3PL).';
COMMENT ON COLUMN delivery_partners.version IS 'Optimistic-lock version for offline-sync conflict resolution.';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_delivery_zones_branch ON delivery_zones(branch_id);
CREATE INDEX IF NOT EXISTS idx_delivery_partners_restaurant ON delivery_partners(restaurant_id);
