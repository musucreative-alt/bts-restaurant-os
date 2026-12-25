-- Migration 009: Seed data for one demo restaurant
-- Seeds: 1 restaurant, 1 branch, roles, permissions, role_permissions,
--        an admin user + assignment, tax config, payment methods,
--        floor/section/table, sample menu with variants/addons,
--        inventory items with stock levels, a supplier, delivery zone/partner.

-- ------------------------------------------------------------
-- 1. Restaurant
-- ------------------------------------------------------------
INSERT INTO restaurants (name, trading_name, gst_number, pan_number, currency, timezone,
                         address_line1, address_line2, city, state, postal_code, country,
                         phone, email, logo_url, is_active, version)
VALUES (
    'BTS',
    'BTS - MG Road',
    '29AABCS1234H1Z5',
    'AABCS1234H',
    'INR',
    'Asia/Kolkata',
    '123 MG Road',
    'Brigade Road',
    'Bengaluru',
    'Karnataka',
    '560001',
    'IN',
    '+91 98765 43210',
    'demo@bts.in',
    NULL,
    TRUE,
    1
) ON CONFLICT (name) DO NOTHING;

-- ------------------------------------------------------------
-- 2. Branch
-- ------------------------------------------------------------
INSERT INTO branches (restaurant_id, name, code, address_line1, address_line2, city, state,
                      postal_code, country, phone, email, timezone, is_active, version)
SELECT id, 'MG Road Branch', 'MG-01', '123 MG Road', 'Brigade Road', 'Bengaluru',
       'Karnataka', '560001', 'IN', '+91 98765 43210', 'demo@bts.in',
       'Asia/Kolkata', TRUE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, code) DO NOTHING;

-- ------------------------------------------------------------
-- 3. Platform user (admin login)
-- ------------------------------------------------------------
INSERT INTO users (email, password_hash, first_name, last_name, phone, is_active, email_verified, version)
VALUES (
    'admin@bts.in',
    '$2b$10$hashplaceholder',
    'Demo',
    'Admin',
    '+91 98765 00000',
    TRUE,
    TRUE,
    1
) ON CONFLICT (email) DO NOTHING;

-- ------------------------------------------------------------
-- 4. Roles (scoped to demo restaurant)
-- ------------------------------------------------------------
INSERT INTO roles (restaurant_id, name, key, description, is_system, is_active, version)
SELECT id, 'Branch Admin', 'branch_admin', 'Full access to all modules at this branch', TRUE, TRUE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, key) DO NOTHING;

INSERT INTO roles (restaurant_id, name, key, description, is_system, is_active, version)
SELECT id, 'Kitchen Manager', 'kitchen_manager', 'Manages menu, recipes, and KDS queues', TRUE, TRUE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, key) DO NOTHING;

INSERT INTO roles (restaurant_id, name, key, description, is_system, is_active, version)
SELECT id, 'Cashier', 'cashier', 'Takes orders and processes payments', TRUE, TRUE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, key) DO NOTHING;

-- ------------------------------------------------------------
-- 5. Permissions
-- ------------------------------------------------------------
INSERT INTO permissions (key, name, description, module, is_active, version)
VALUES
    ('menu:read', 'Read Menu', 'View menu categories and items', 'menu', TRUE, 1),
    ('menu:create', 'Create Menu Item', 'Add new menu items', 'menu', TRUE, 1),
    ('menu:update', 'Update Menu Item', 'Edit menu items', 'menu', TRUE, 1),
    ('menu:delete', 'Delete Menu Item', 'Remove menu items', 'menu', TRUE, 1),
    ('order:read', 'Read Orders', 'View orders', 'orders', TRUE, 1),
    ('order:create', 'Create Order', 'Place new orders', 'orders', TRUE, 1),
    ('order:update', 'Update Order', 'Modify orders', 'orders', TRUE, 1),
    ('order:void', 'Void Order', 'Cancel/void orders', 'orders', TRUE, 1),
    ('payment:process', 'Process Payment', 'Record payments', 'payments', TRUE, 1),
    ('inventory:read', 'Read Inventory', 'View stock levels', 'inventory', TRUE, 1),
    ('inventory:adjust', 'Adjust Stock', 'Record stock adjustments', 'inventory', TRUE, 1),
    ('purchase:read', 'Read Purchase Orders', 'View POs', 'procurement', TRUE, 1),
    ('purchase:create', 'Create Purchase Order', 'Raise POs', 'procurement', TRUE, 1),
    ('staff:read', 'Read Staff', 'View employees and shifts', 'staff', TRUE, 1),
    ('staff:manage', 'Manage Staff', 'Create/edit employees', 'staff', TRUE, 1),
    ('reports:read', 'Read Reports', 'View reports', 'reports', TRUE, 1),
    ('settings:manage', 'Manage Settings', 'Configure restaurant settings', 'settings', TRUE, 1)
ON CONFLICT (key) DO NOTHING;

-- ------------------------------------------------------------
-- 6. Role -> Permission grants (Branch Admin gets all)
-- ------------------------------------------------------------
INSERT INTO role_permissions (role_id, permission_id, granted_by)
SELECT r.id, p.id, u.id
FROM roles r
JOIN permissions p ON TRUE
JOIN users u ON u.email = 'admin@bts.in'
WHERE r.restaurant_id = (SELECT id FROM restaurants WHERE name = 'BTS')
  AND r.key = 'branch_admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ------------------------------------------------------------
-- 7. User -> Role assignment (admin -> branch admin at demo branch)
-- ------------------------------------------------------------
INSERT INTO user_role_assignments (user_id, role_id, restaurant_id, branch_id, is_active, assigned_by, version)
SELECT u.id, r.id, r.restaurant_id, b.id, TRUE, u.id, 1
FROM users u
JOIN roles r ON r.key = 'branch_admin'
JOIN branches b ON b.restaurant_id = r.restaurant_id AND b.code = 'MG-01'
WHERE u.email = 'admin@bts.in'
ON CONFLICT (user_id, role_id, restaurant_id, branch_id) DO NOTHING;

-- ------------------------------------------------------------
-- 8. Tax config (GST slabs)
-- ------------------------------------------------------------
INSERT INTO tax_config (restaurant_id, name, cgst_rate, sgst_rate, igst_rate, cess_rate, applies_to, effective_from, version)
SELECT id, 'CGST + SGST 5%', 0.0250, 0.0250, 0.0000, 0.0000, 'food', CURRENT_DATE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;

INSERT INTO tax_config (restaurant_id, name, cgst_rate, sgst_rate, igst_rate, cess_rate, applies_to, effective_from, version)
SELECT id, 'CGST + SGST 12%', 0.0600, 0.0600, 0.0000, 0.0000, 'food', CURRENT_DATE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;

INSERT INTO tax_config (restaurant_id, name, cgst_rate, sgst_rate, igst_rate, cess_rate, applies_to, effective_from, version)
SELECT id, 'CGST + SGST 18%', 0.0900, 0.0900, 0.0000, 0.0000, 'food', CURRENT_DATE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;

INSERT INTO tax_config (restaurant_id, name, cgst_rate, sgst_rate, igst_rate, cess_rate, applies_to, effective_from, version)
SELECT id, 'CGST + SGST 28%', 0.1400, 0.1400, 0.0000, 0.0000, 'food', CURRENT_DATE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------
-- 9. Payment methods
-- ------------------------------------------------------------
INSERT INTO payment_methods (restaurant_id, name, code, requires_gateway, sort_order, is_active, version)
SELECT id, 'Cash', 'cash', FALSE, 1, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, code) DO NOTHING;
INSERT INTO payment_methods (restaurant_id, name, code, requires_gateway, sort_order, is_active, version)
SELECT id, 'Card', 'card', TRUE, 2, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, code) DO NOTHING;
INSERT INTO payment_methods (restaurant_id, name, code, requires_gateway, sort_order, is_active, version)
SELECT id, 'UPI', 'upi', TRUE, 3, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, code) DO NOTHING;
INSERT INTO payment_methods (restaurant_id, name, code, requires_gateway, sort_order, is_active, version)
SELECT id, 'Wallet', 'wallet', TRUE, 4, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, code) DO NOTHING;
INSERT INTO payment_methods (restaurant_id, name, code, requires_gateway, sort_order, is_active, version)
SELECT id, 'Online', 'online', TRUE, 5, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, code) DO NOTHING;

-- ------------------------------------------------------------
-- 10. Floor, section, tables
-- ------------------------------------------------------------
INSERT INTO floors (restaurant_id, branch_id, name, display_order, is_active, version)
SELECT id, id, 'Ground Floor', 1, TRUE, 1 FROM branches WHERE code = 'MG-01'
ON CONFLICT DO NOTHING;

INSERT INTO sections (floor_id, name, display_order, is_active, version)
SELECT f.id, 'Main Hall', 1, TRUE, 1
FROM floors f JOIN branches b ON b.id = f.branch_id WHERE b.code = 'MG-01'
ON CONFLICT DO NOTHING;

-- Ground floor tables T1..T8
INSERT INTO tables (restaurant_id, branch_id, floor_id, section_id, name, capacity, status, version)
SELECT r.id, b.id, f.id, s.id,
       'T' || g.n, 4, 'free', 1
FROM restaurants r
JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN floors f ON f.branch_id = b.id AND f.name = 'Ground Floor'
JOIN sections s ON s.floor_id = f.id AND s.name = 'Main Hall'
CROSS JOIN generate_series(1, 8) AS g(n)
ON CONFLICT (branch_id, name) DO NOTHING;

-- ------------------------------------------------------------
-- 11. Menu categories
-- ------------------------------------------------------------
INSERT INTO menu_categories (restaurant_id, branch_id, name, slug, description, sort_order, is_active, version)
SELECT id, id, 'Starters', 'starters', 'Appetizers to begin the meal', 1, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, slug) DO NOTHING;

INSERT INTO menu_categories (restaurant_id, branch_id, name, slug, description, sort_order, is_active, version)
SELECT id, id, 'Main Course', 'main-course', 'Curries, breads and rice', 2, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, slug) DO NOTHING;

INSERT INTO menu_categories (restaurant_id, branch_id, name, slug, description, sort_order, is_active, version)
SELECT id, id, 'Beverages', 'beverages', 'Cold and hot drinks', 3, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, slug) DO NOTHING;

INSERT INTO menu_categories (restaurant_id, branch_id, name, slug, description, sort_order, is_active, version)
SELECT id, id, 'Desserts', 'desserts', 'Sweet endings', 4, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT (restaurant_id, slug) DO NOTHING;

-- ------------------------------------------------------------
-- 12. Menu items (with tax override per item)
-- ------------------------------------------------------------
INSERT INTO menu_items (restaurant_id, branch_id, category_id, name, description, sku, base_price,
                        tax_rate, is_veg, is_available, preparation_min, version)
SELECT r.id, b.id, c.id, 'Paneer Tikka', 'Grilled cottage cheese with spices', 'M-ST-01',
       240.00, 0.0500, TRUE, TRUE, 15, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN menu_categories c ON c.restaurant_id = r.id AND c.slug = 'starters'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, sku) DO NOTHING;

INSERT INTO menu_items (restaurant_id, branch_id, category_id, name, description, sku, base_price,
                        tax_rate, is_veg, is_available, preparation_min, version)
SELECT r.id, b.id, c.id, 'Chicken Biryani', 'Hyderabadi dum biryani', 'M-MC-01',
       320.00, 0.0500, FALSE, TRUE, 25, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN menu_categories c ON c.restaurant_id = r.id AND c.slug = 'main-course'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, sku) DO NOTHING;

INSERT INTO menu_items (restaurant_id, branch_id, category_id, name, description, sku, base_price,
                        tax_rate, is_veg, is_available, preparation_min, version)
SELECT r.id, b.id, c.id, 'Masala Chai', 'Spiced Indian tea', 'M-BEV-01',
       30.00, 0.0500, TRUE, TRUE, 5, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN menu_categories c ON c.restaurant_id = r.id AND c.slug = 'beverages'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, sku) DO NOTHING;

INSERT INTO menu_items (restaurant_id, branch_id, category_id, name, description, sku, base_price,
                        tax_rate, is_veg, is_available, preparation_min, version)
SELECT r.id, b.id, c.id, 'Gulab Jamun', 'Sugar-soaked milk solids', 'M-DES-01',
       60.00, 0.0500, TRUE, TRUE, 5, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN menu_categories c ON c.restaurant_id = r.id AND c.slug = 'desserts'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, sku) DO NOTHING;

-- ------------------------------------------------------------
-- 13. Item variants (size for Chai)
-- ------------------------------------------------------------
INSERT INTO item_variants (menu_item_id, name, option_name, price_adjustment, sort_order, is_active, version)
SELECT m.id, 'Size', 'Regular', 0.00, 1, TRUE, 1
FROM menu_items m JOIN menu_categories c ON c.id = m.category_id
JOIN restaurants r ON r.id = m.restaurant_id
WHERE m.sku = 'M-BEV-01' AND r.name = 'BTS'
ON CONFLICT (menu_item_id, option_name) DO NOTHING;

INSERT INTO item_variants (menu_item_id, name, option_name, price_adjustment, sort_order, is_active, version)
SELECT m.id, 'Size', 'Large', 15.00, 2, TRUE, 1
FROM menu_items m JOIN menu_categories c ON c.id = m.category_id
JOIN restaurants r ON r.id = m.restaurant_id
WHERE m.sku = 'M-BEV-01' AND r.name = 'BTS'
ON CONFLICT (menu_item_id, option_name) DO NOTHING;

-- ------------------------------------------------------------
-- 14. Item addons
-- ------------------------------------------------------------
INSERT INTO item_addons (restaurant_id, name, price, tax_rate, is_active, version)
SELECT id, 'Extra Cheese', 40.00, 0.0500, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;
INSERT INTO item_addons (restaurant_id, name, price, tax_rate, is_active, version)
SELECT id, 'Extra Paneer', 60.00, 0.0500, TRUE, 1 FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;

-- Link addons to Paneer Tikka
INSERT INTO menu_item_addons (menu_item_id, addon_id, is_required, min_qty, max_qty, sort_order, version)
SELECT m.id, a.id, FALSE, 0, 2, 1, 1
FROM menu_items m
JOIN item_addons a ON a.restaurant_id = m.restaurant_id AND a.name = 'Extra Paneer'
JOIN restaurants r ON r.id = m.restaurant_id
WHERE m.sku = 'M-ST-01' AND r.name = 'BTS'
ON CONFLICT (menu_item_id, addon_id) DO NOTHING;

-- ------------------------------------------------------------
-- 15. Inventory items + stock levels
-- ------------------------------------------------------------
INSERT INTO inventory_items (restaurant_id, branch_id, name, sku, unit, category, par_level, is_active, version)
SELECT r.id, b.id, 'Paneer', 'INV-DAIRY-01', 'kg', 'Dairy', 10, TRUE, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, sku) DO NOTHING;

INSERT INTO inventory_items (restaurant_id, branch_id, name, sku, unit, category, par_level, is_active, version)
SELECT r.id, b.id, 'Chicken', 'INV-MEAT-01', 'kg', 'Meat', 15, TRUE, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, sku) DO NOTHING;

INSERT INTO inventory_items (restaurant_id, branch_id, name, sku, unit, category, par_level, is_active, version)
SELECT r.id, b.id, 'Basmati Rice', 'INV-GRAIN-01', 'kg', 'Grain', 25, TRUE, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, sku) DO NOTHING;

INSERT INTO inventory_items (restaurant_id, branch_id, name, sku, unit, category, par_level, is_active, version)
SELECT r.id, b.id, 'Tea Leaves', 'INV-BEV-01', 'kg', 'Beverage', 5, TRUE, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, sku) DO NOTHING;

INSERT INTO inventory_items (restaurant_id, branch_id, name, sku, unit, category, par_level, is_active, version)
SELECT r.id, b.id, 'Sugar', 'INV-GROC-01', 'kg', 'Grocery', 20, TRUE, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, sku) DO NOTHING;

-- Stock levels for each inventory item
INSERT INTO stock_levels (restaurant_id, branch_id, inventory_item_id, quantity_on_hand, reserved_quantity, version)
SELECT r.id, b.id, i.id, 20.000, 0.000, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN inventory_items i ON i.restaurant_id = r.id AND i.branch_id = b.id AND i.sku = 'INV-DAIRY-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, inventory_item_id) DO NOTHING;

INSERT INTO stock_levels (restaurant_id, branch_id, inventory_item_id, quantity_on_hand, reserved_quantity, version)
SELECT r.id, b.id, i.id, 30.000, 0.000, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN inventory_items i ON i.restaurant_id = r.id AND i.branch_id = b.id AND i.sku = 'INV-MEAT-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, inventory_item_id) DO NOTHING;

INSERT INTO stock_levels (restaurant_id, branch_id, inventory_item_id, quantity_on_hand, reserved_quantity, version)
SELECT r.id, b.id, i.id, 50.000, 0.000, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN inventory_items i ON i.restaurant_id = r.id AND i.branch_id = b.id AND i.sku = 'INV-GRAIN-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, inventory_item_id) DO NOTHING;

INSERT INTO stock_levels (restaurant_id, branch_id, inventory_item_id, quantity_on_hand, reserved_quantity, version)
SELECT r.id, b.id, i.id, 10.000, 0.000, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN inventory_items i ON i.restaurant_id = r.id AND i.branch_id = b.id AND i.sku = 'INV-BEV-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, inventory_item_id) DO NOTHING;

INSERT INTO stock_levels (restaurant_id, branch_id, inventory_item_id, quantity_on_hand, reserved_quantity, version)
SELECT r.id, b.id, i.id, 40.000, 0.000, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
JOIN inventory_items i ON i.restaurant_id = r.id AND i.branch_id = b.id AND i.sku = 'INV-GROC-01'
WHERE r.name = 'BTS'
ON CONFLICT (restaurant_id, branch_id, inventory_item_id) DO NOTHING;

-- ------------------------------------------------------------
-- 16. Supplier
-- ------------------------------------------------------------
INSERT INTO suppliers (restaurant_id, name, contact_person, phone, email, gst_number,
                       address_line1, city, state, postal_code, country, payment_terms, is_active, version)
SELECT id, 'FreshMart Wholesale', 'Ramesh Kumar', '+91 98765 11111',
       'ramesh@freshmart.in', '29AABCF5678K1Z2', '45 Industrial Area', 'Bengaluru',
       'Karnataka', '560002', 'IN', 'Net 30', TRUE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------
-- 17. Delivery zone + partner
-- ------------------------------------------------------------
INSERT INTO delivery_zones (restaurant_id, branch_id, name, pincodes, delivery_fee,
                            min_order_value, max_distance_km, is_active, version)
SELECT id, b.id, 'MG Road 5km', ARRAY['560001','560002','560003','560005','560025'],
       30.00, 199.00, 5.00, TRUE, 1
FROM restaurants r JOIN branches b ON b.restaurant_id = r.id AND b.code = 'MG-01'
WHERE r.name = 'BTS'
ON CONFLICT DO NOTHING;

INSERT INTO delivery_partners (restaurant_id, name, phone, email, vehicle_type, is_active, is_available, version)
SELECT id, 'City Express', '+91 98765 22222', 'ops@cityexpress.in', 'bike', TRUE, TRUE, 1
FROM restaurants WHERE name = 'BTS'
ON CONFLICT DO NOTHING;
