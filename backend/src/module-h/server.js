require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

// Prevent unhandled rejections from killing the process
process.on('unhandledRejection', (err) => {
  console.error('[UnhandledRejection]', err?.message ?? err);
});

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? '*', credentials: true }));
function bodyParser(req, res, next) {
  if (req.path.startsWith('/webhooks')) {
    express.raw({ type: 'application/json' })(req, res, (err) => {
      if (err) return next(err);
      req.rawBody = (req.body && Buffer.isBuffer(req.body)) ? req.body.toString('utf8') : '';
      try { req.body = req.rawBody ? JSON.parse(req.rawBody) : {}; } catch { req.body = {}; }
      next();
    });
  } else {
    express.json()(req, res, (err) => {
      if (err) return next(err);
      express.urlencoded({ extended: true })(req, res, next);
    });
  }
}
app.use(bodyParser);

const PORT = parseInt(process.env.PORT || '4000', 10);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-change-me-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
const DB_PATH = process.env.DB_PATH || './module-h.sqlite';
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || 'http://localhost:4000';

const CGST_RATE = parseFloat(process.env.CGST_RATE || '9');
const SGST_RATE = parseFloat(process.env.SGST_RATE || '9');
const DEFAULT_DELIVERY_CHARGE = parseFloat(process.env.DEFAULT_DELIVERY_CHARGE || '40');

// ---------- Database ----------
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function run(sql, params = []) {
  return db.prepare(sql).run(params);
}
function get(sql, params = []) {
  return db.prepare(sql).get(params);
}
function all(sql, params = []) {
  return db.prepare(sql).all(params);
}

const schema = `
CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, address TEXT, phone TEXT, email TEXT,
  gstNumber TEXT, status TEXT DEFAULT 'active',
  isOnlineOrderingEnabled INTEGER DEFAULT 1, isQrOrderingEnabled INTEGER DEFAULT 1,
  createdAt TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, branchId TEXT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  passwordHash TEXT NOT NULL, role TEXT DEFAULT 'customer', phone TEXT,
  isActive INTEGER DEFAULT 1, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(branchId) REFERENCES branches(id)
);
CREATE TABLE IF NOT EXISTS menu_categories (
  id TEXT PRIMARY KEY, branchId TEXT, name TEXT NOT NULL, description TEXT,
  sortOrder INTEGER DEFAULT 0, isActive INTEGER DEFAULT 1, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(branchId) REFERENCES branches(id)
);
CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY, branchId TEXT, categoryId TEXT, name TEXT NOT NULL, description TEXT,
  price REAL NOT NULL, gstRate REAL DEFAULT 5, hsnCode TEXT, itemType TEXT DEFAULT 'veg',
  imageUrl TEXT, isActive INTEGER DEFAULT 1, sortOrder INTEGER DEFAULT 0, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(branchId) REFERENCES branches(id), FOREIGN KEY(categoryId) REFERENCES menu_categories(id)
);
CREATE TABLE IF NOT EXISTS tables (
  id TEXT PRIMARY KEY, branchId TEXT, tableNumber TEXT NOT NULL, qrToken TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'free', isActive INTEGER DEFAULT 1, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(branchId) REFERENCES branches(id)
);
CREATE TABLE IF NOT EXISTS delivery_zones (
  id TEXT PRIMARY KEY, branchId TEXT, name TEXT NOT NULL, minOrder REAL DEFAULT 0,
  deliveryCharge REAL DEFAULT 0, estimatedMinutes INTEGER, isActive INTEGER DEFAULT 1,
  createdAt TEXT DEFAULT (datetime('now')), FOREIGN KEY(branchId) REFERENCES branches(id)
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, orderNumber TEXT UNIQUE NOT NULL, branchId TEXT, userId TEXT, tableId TEXT,
  orderType TEXT NOT NULL, status TEXT DEFAULT 'pending', paymentMode TEXT NOT NULL,
  paymentStatus TEXT DEFAULT 'pending', paymentId TEXT, subtotal REAL DEFAULT 0,
  deliveryCharge REAL DEFAULT 0, gstAmount REAL DEFAULT 0, totalAmount REAL NOT NULL,
  customerName TEXT, customerPhone TEXT, deliveryAddress TEXT, deliveryZoneId TEXT,
  deliveryPartnerId TEXT, invoiceNumber TEXT, invoiceGenerated INTEGER DEFAULT 0,
  acceptedAt TEXT, rejectedAt TEXT, rejectionReason TEXT,
  createdAt TEXT DEFAULT (datetime('now')), updatedAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(branchId) REFERENCES branches(id), FOREIGN KEY(userId) REFERENCES users(id),
  FOREIGN KEY(tableId) REFERENCES tables(id), FOREIGN KEY(deliveryZoneId) REFERENCES delivery_zones(id),
  FOREIGN KEY(deliveryPartnerId) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY, orderId TEXT, menuItemId TEXT, name TEXT NOT NULL, price REAL NOT NULL,
  quantity INTEGER DEFAULT 1, gstRate REAL DEFAULT 5, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(orderId) REFERENCES orders(id), FOREIGN KEY(menuItemId) REFERENCES menu_items(id)
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, orderId TEXT, gateway TEXT, gatewayOrderId TEXT, gatewayPaymentId TEXT,
  gatewaySignature TEXT, amount REAL NOT NULL, currency TEXT DEFAULT 'INR', status TEXT DEFAULT 'pending',
  rawWebhook TEXT, verifiedAt TEXT, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(orderId) REFERENCES orders(id)
);
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY, orderId TEXT, invoiceNumber TEXT UNIQUE, gstNumber TEXT,
  customerGstNumber TEXT, pdfPath TEXT, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(orderId) REFERENCES orders(id)
);
CREATE TABLE IF NOT EXISTS invoice_settings (
  id INTEGER PRIMARY KEY CHECK(id=1), prefix TEXT DEFAULT 'INV', padding INTEGER DEFAULT 4, nextNumber INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS whatsapp_config (
  id INTEGER PRIMARY KEY CHECK(id=1), provider TEXT DEFAULT 'mock', apiEndpoint TEXT, apiKey TEXT,
  templateOrderConfirmed TEXT, templateOrderRejected TEXT, templateOrderOutForDelivery TEXT, templateOrderDelivered TEXT
);
CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY, userId TEXT, sessionId TEXT, branchId TEXT, updatedAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(userId) REFERENCES users(id), FOREIGN KEY(branchId) REFERENCES branches(id)
);
CREATE TABLE IF NOT EXISTS cart_items (
  id TEXT PRIMARY KEY, cartId TEXT, menuItemId TEXT, name TEXT NOT NULL, price REAL NOT NULL,
  quantity INTEGER DEFAULT 1, gstRate REAL DEFAULT 5, createdAt TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(cartId) REFERENCES carts(id), FOREIGN KEY(menuItemId) REFERENCES menu_items(id)
);
`;
db.exec(schema);

// ---------- Seed ----------
function seed() {
  let branchId = uuidv4();
  const existing = get('SELECT id FROM branches LIMIT 1');
  if (!existing) {
    run(`INSERT INTO branches (id,name,address,phone,email,gstNumber,status,isOnlineOrderingEnabled,isQrOrderingEnabled)
      VALUES (?,?,?,?,?,?,?,1,1)`,
      [branchId, process.env.DEFAULT_BRANCH_NAME, process.env.DEFAULT_BRANCH_ADDRESS,
       process.env.DEFAULT_BRANCH_PHONE, process.env.DEFAULT_BRANCH_EMAIL ?? 'main@example.com',
       process.env.DEFAULT_BRANCH_GST, 'active']);
  } else {
    branchId = existing.id;
  }
  // default users
  const ensureUser = (email, password, name, role, branchId) => {
    const u = get('SELECT id FROM users WHERE email = ?', [email]);
    if (!u) {
      const id = uuidv4();
      run(`INSERT INTO users (id,branchId,name,email,passwordHash,role,phone,isActive)
        VALUES (?,?,?,?,?,?,?,1)`,
        [id, branchId, name, email, bcrypt.hashSync(password, SALT_ROUNDS), role, '+91 00000 00000']);
      return id;
    }
    return u.id;
  };
  const adminId = ensureUser('admin@example.com', 'Admin@123', 'Admin User', 'admin', branchId);
  const staffId = ensureUser('staff@example.com', 'Staff@123', 'Branch Staff', 'staff', branchId);
  const partnerId = ensureUser('partner@example.com', 'Partner@123', 'Delivery Partner', 'delivery_partner', branchId);
  const customerId = ensureUser('customer@example.com', 'Customer@123', 'Sample Customer', 'customer', branchId);

  // invoice settings
  if (!get('SELECT id FROM invoice_settings WHERE id=1')) {
    run(`INSERT INTO invoice_settings (id,prefix,padding,nextNumber) VALUES (1,?,?,?)`,
      [process.env.INVOICE_PREFIX || 'INV', parseInt(process.env.INVOICE_PADDING || '4',10), parseInt(process.env.INVOICE_START_NUMBER || '1',10)]);
  }
  // whatsapp config
  if (!get('SELECT id FROM whatsapp_config WHERE id=1')) {
    run(`INSERT INTO whatsapp_config (id,provider,templateOrderConfirmed,templateOrderRejected,templateOrderOutForDelivery,templateOrderDelivered)
      VALUES (1,'mock','Your order {{orderNumber}} has been confirmed. Thank you!','Sorry, your order {{orderNumber}} could not be accepted. Reason: {{reason}}','Your order {{orderNumber}} is out for delivery.','Your order {{orderNumber}} has been delivered. Enjoy your meal!')`);
  }
  // menu categories & items
  const catId = uuidv4();
  run(`INSERT INTO menu_categories (id,branchId,name,description,sortOrder,isActive) VALUES (?,?,?,?,?,1)`,
    [catId, branchId, 'Beverages', 'Cold & hot drinks', 1]);
  const itemId = uuidv4();
  run(`INSERT INTO menu_items (id,branchId,categoryId,name,description,price,gstRate,hsnCode,itemType,isActive,sortOrder)
    VALUES (?,?,?,?,?,?,?,?,?,1,1)`,
    [itemId, branchId, catId, 'Cold Coffee', 'Chilled coffee beverage', 120, 5, '2201', 'veg']);
  const itemId2 = uuidv4();
  run(`INSERT INTO menu_items (id,branchId,categoryId,name,description,price,gstRate,hsnCode,itemType,isActive,sortOrder)
    VALUES (?,?,?,?,?,?,?,?,?,1,2)`,
    [itemId2, branchId, catId, 'Masala Chai', 'Spiced Indian tea', 40, 5, '2201', 'veg']);

  // tables with qr tokens
  for (let i = 1; i <= 3; i++) {
    const tid = uuidv4();
    const qr = `qr-table-${branchId.slice(0,8)}-t${i}`;
    const exists = get('SELECT id FROM tables WHERE qrToken = ?', [qr]);
    if (!exists) {
      run(`INSERT INTO tables (id,branchId,tableNumber,qrToken,status,isActive) VALUES (?,?,?,?,'free',1)`,
        [tid, branchId, `T${i}`, qr]);
    }
  }
  // delivery zones
  const zoneId = uuidv4();
  const zExists = get('SELECT id FROM delivery_zones WHERE name = ?', ['City Center']);
  if (!zExists) {
    run(`INSERT INTO delivery_zones (id,branchId,name,minOrder,deliveryCharge,estimatedMinutes,isActive)
      VALUES (?,?,?,?,?,?,1)`, [zoneId, branchId, 'City Center', 200, 40, 30]);
  }
  return { branchId, adminId, staffId, partnerId, customerId };
}
const SEED = seed();

// ---------- Helpers ----------
const gstRate = () => CGST_RATE + SGST_RATE;
const signToken = (user) => jwt.sign({ sub: user.id, email: user.email, role: user.role, branchId: user.branchId ?? null }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
const authRequired = (req, res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
const optionalAuth = (req, res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (token) { try { req.user = jwt.verify(token, JWT_SECRET); } catch (e) { req.user = undefined; } }
  next();
};
const roleRequired = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient role' });
  next();
};
const scopeOrder = (order, user) => {
  if (!user) return;
  if (user.role === 'admin') return;
  if (user.role === 'staff') { if (order.branchId !== user.branchId) throw new ForbiddenError('Not your branch order'); return; }
  if (user.role === 'delivery_partner') { if (order.deliveryPartnerId !== user.sub) throw new ForbiddenError('Not assigned to you'); return; }
  if (user.role === 'customer') { if (order.userId !== user.sub) throw new ForbiddenError('Not your order'); return; }
};
class ForbiddenError extends Error { constructor(m){ super(m); this.status=403; } }

app.use(optionalAuth);

// get or create cart
function getCartId(req) {
  // authenticated user cart > session cart
  if (req.user) return `user_${req.user.sub}`;
  const sid = req.query.sessionId || req.headers['x-session-id'];
  if (!sid) throw new Error('sessionId required for guest cart');
  return `session_${sid}`;
}

// ---------- Auth ----------
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, name, role = 'customer', branchId, phone } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'email, password, name required' });
    if (get('SELECT id FROM users WHERE email = ?', [email])) return res.status(409).json({ error: 'Email already registered' });
    const id = uuidv4();
    run(`INSERT INTO users (id,branchId,name,email,passwordHash,role,phone,isActive) VALUES (?,?,?,?,?,?,?,1)`,
      [id, branchId ?? null, name, email, bcrypt.hashSync(password, SALT_ROUNDS), role, phone ?? null]);
    const user = { id, email, name, role, branchId: branchId ?? null };
    return res.status(201).json({ accessToken: signToken(user), user });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  if (!bcrypt.compareSync(password, user.passwordHash)) return res.status(401).json({ error: 'Invalid credentials' });
  if (!user.isActive) return res.status(401).json({ error: 'Account deactivated' });
  const safe = { id: user.id, email: user.email, name: user.name, role: user.role, branchId: user.branchId };
  return res.json({ accessToken: signToken(safe), user: safe });
});

app.get('/api/auth/me', authRequired, (req, res) => {
  const user = get('SELECT id,email,name,role,branchId,isActive FROM users WHERE id = ?', [req.user.sub]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role, branchId: user.branchId } });
});

// ---------- Branches ----------
app.get('/api/branches', (req, res) => {
  const online = req.query.online === 'true';
  const sql = online
    ? 'SELECT * FROM branches WHERE isOnlineOrderingEnabled=1 AND status=\'active\' ORDER BY name'
    : 'SELECT * FROM branches ORDER BY name';
  res.json(all(sql));
});
app.get('/api/branches/:id', (req, res) => {
  const b = get('SELECT * FROM branches WHERE id = ?', [req.params.id]);
  if (!b) return res.status(404).json({ error: 'Branch not found' });
  res.json(b);
});

// ---------- Menu ----------
app.get('/api/menu/categories', (req, res) => {
  const { branchId } = req.query;
  const sql = branchId ? 'SELECT * FROM menu_categories WHERE isActive=1 AND branchId=? ORDER BY sortOrder' : 'SELECT * FROM menu_categories WHERE isActive=1 ORDER BY sortOrder';
  res.json(all(sql, branchId ? [branchId] : []));
});
app.get('/api/menu/items', (req, res) => {
  const { branchId, categoryId } = req.query;
  let sql = 'SELECT mi.*, mc.name AS categoryName FROM menu_items mi LEFT JOIN menu_categories mc ON mi.categoryId=mc.id WHERE mi.isActive=1';
  const params = [];
  if (branchId) { sql += ' AND mi.branchId = ?'; params.push(branchId); }
  if (categoryId) { sql += ' AND mi.categoryId = ?'; params.push(categoryId); }
  sql += ' ORDER BY mi.sortOrder, mi.name';
  res.json(all(sql, params));
});
app.get('/api/menu/items/:id', (req, res) => {
  const item = get('SELECT mi.*, mc.name AS categoryName FROM menu_items mi LEFT JOIN menu_categories mc ON mi.categoryId=mc.id WHERE mi.id=?', [req.params.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

// ---------- Tables / QR ----------
app.get('/api/tables', (req, res) => {
  const { branchId } = req.query;
  const sql = branchId ? 'SELECT * FROM tables WHERE isActive=1 AND branchId=? ORDER BY tableNumber' : 'SELECT * FROM tables WHERE isActive=1 ORDER BY tableNumber';
  res.json(all(sql, branchId ? [branchId] : []));
});
app.get('/api/tables/qr/:qrToken', (req, res) => {
  const t = get('SELECT t.*, b.name AS branchName, b.gstNumber FROM tables t LEFT JOIN branches b ON t.branchId=b.id WHERE t.qrToken=? AND t.isActive=1', [req.params.qrToken]);
  if (!t) return res.status(404).json({ error: 'Table not found' });
  res.json({ id: t.id, tableNumber: t.tableNumber, branch: { id: t.branchId, name: t.branchName, gstNumber: t.gstNumber } });
});

// ---------- Cart ----------
app.get('/api/cart', (req, res) => {
  try {
    const cartId = getCartId(req);
    let cart = get('SELECT * FROM carts WHERE id = ?', [cartId]);
    if (!cart) {
      const id = cartId;
      const [kind, ref] = id.split('_');
      run(`INSERT INTO carts (id,userId,sessionId,branchId) VALUES (?,?,?,?)`,
        [id, kind === 'user' ? ref : null, kind === 'session' ? ref : null, null]);
      cart = { id, userId: kind === 'user' ? ref : null, sessionId: kind === 'session' ? ref : null, branchId: null };
    }
    const items = all('SELECT * FROM cart_items WHERE cartId = ?', [cart.id]);
    let subtotal=0, gst=0;
    for (const it of items) { subtotal += Number(it.price)*it.quantity; gst += (Number(it.price)*it.quantity*Number(it.gstRate))/100; }
    res.json({ cart, items, totals: { subtotal, gst, total: subtotal+gst, itemCount: items.length } });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/cart/items', (req, res) => {
  try {
    const cartId = getCartId(req);
    let cart = get('SELECT * FROM carts WHERE id = ?', [cartId]);
    if (!cart) {
      const [kind, ref] = cartId.split('_');
      run(`INSERT INTO carts (id,userId,sessionId,branchId) VALUES (?,?,?,?)`,
        [cartId, kind==='user'?ref:null, kind==='session'?ref:null, null]);
      cart = { id: cartId, branchId: null };
    }
    const { menuItemId, quantity = 1 } = req.body;
    const item = get('SELECT * FROM menu_items WHERE id = ?', [menuItemId]);
    if (!item) return res.status(404).json({ error: 'Menu item not found' });
    if (!item.isActive) return res.status(400).json({ error: 'Item not available' });
    const existing = get('SELECT * FROM cart_items WHERE cartId=? AND menuItemId=?', [cart.id, menuItemId]);
    if (existing) {
      run(`UPDATE cart_items SET quantity=quantity+? WHERE id=?`, [quantity, existing.id]);
    } else {
      run(`INSERT INTO cart_items (id,cartId,menuItemId,name,price,quantity,gstRate) VALUES (?,?,?,?,?,?,?)`,
        [uuidv4(), cart.id, menuItemId, item.name, item.price, quantity, item.gstRate]);
    }
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.patch('/api/cart/items/:id', (req, res) => {
  const { quantity } = req.body;
  const cartId = getCartId(req);
  const ci = get('SELECT * FROM cart_items WHERE id=? AND cartId=?', [req.params.id, cartId]);
  if (!ci) return res.status(404).json({ error: 'Cart item not found' });
  run(`UPDATE cart_items SET quantity=? WHERE id=?`, [quantity, ci.id]);
  res.json({ ok: true });
});
app.delete('/api/cart/items/:id', (req, res) => {
  const cartId = getCartId(req);
  const ci = get('SELECT * FROM cart_items WHERE id=? AND cartId=?', [req.params.id, cartId]);
  if (!ci) return res.status(404).json({ error: 'Cart item not found' });
  run(`DELETE FROM cart_items WHERE id=?`, [ci.id]);
  res.json({ ok: true });
});
app.delete('/api/cart', (req, res) => {
  const cartId = getCartId(req);
  run(`DELETE FROM cart_items WHERE cartId=?`, [cartId]);
  res.json({ ok: true });
});

// ---------- Orders ----------
function orderTotal(items) {
  let subtotal=0, gst=0;
  for (const it of items) { subtotal += Number(it.price)*it.quantity; gst += (Number(it.price)*it.quantity*Number(it.gstRate))/100; }
  return { subtotal, gst: Math.round(gst*100)/100 };
}
app.post('/api/orders', (req, res) => {
  try {
    const { orderType, paymentMode, customerName, customerPhone, deliveryAddress, deliveryZoneId, tableId, branchId } = req.body;
    const cartId = getCartId(req);
    const items = all('SELECT * FROM cart_items WHERE cartId = ?', [cartId]);
    if (!items.length) return res.status(400).json({ error: 'Cart is empty' });
    const branch = get('SELECT * FROM branches WHERE id = ?', [branchId]);
    if (!branch) return res.status(404).json({ error: 'Branch not found' });
    const { subtotal, gst } = orderTotal(items);
    const deliveryCharge = orderType === 'delivery' ? DEFAULT_DELIVERY_CHARGE : 0;
    const total = Math.round((subtotal + gst + deliveryCharge)*100)/100;
    const orderNumber = 'ORD-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2,6).toUpperCase();
    const userId = req.user ? req.user.sub : null;
    const id = uuidv4();
    run(`INSERT INTO orders (id,orderNumber,branchId,userId,tableId,orderType,status,paymentMode,paymentStatus,subtotal,deliveryCharge,gstAmount,totalAmount,customerName,customerPhone,deliveryAddress,deliveryZoneId,invoiceGenerated)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)`,
      [id, orderNumber, branchId, userId, tableId, orderType, 'pending', paymentMode, 'pending', subtotal, deliveryCharge, gst, total,
       customerName ?? null, customerPhone ?? null, deliveryAddress ?? null, deliveryZoneId ?? null]);
    for (const it of items) {
      run(`INSERT INTO order_items (id,orderId,menuItemId,name,price,quantity,gstRate) VALUES (?,?,?,?,?,?,?)`,
        [uuidv4(), id, it.menuItemId, it.name, it.price, it.quantity, it.gstRate]);
    }
    run(`DELETE FROM cart_items WHERE cartId=?`, [cartId]);
    const order = get('SELECT * FROM orders WHERE id = ?', [id]);
    res.status(201).json(order);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/orders', authRequired, (req, res) => {
  const { branchId, status } = req.query;
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params = [];
  const role = req.user.role;
  if (role === 'customer') { sql += ' AND userId = ?'; params.push(req.user.sub); }
  else if (role === 'delivery_partner') { sql += ' AND deliveryPartnerId = ?'; params.push(req.user.sub); }
  else if (role === 'staff') { sql += ' AND branchId = ?'; params.push(req.user.branchId); }
  if (branchId) { sql += ' AND branchId = ?'; params.push(branchId); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  sql += ' ORDER BY createdAt DESC';
  res.json(all(sql, params));
});
app.get('/api/orders/:id', authRequired, (req, res) => {
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  try { scopeOrder(order, req.user); } catch (e) { return res.status(e.status||403).json({ error: e.message }); }
  order.items = all('SELECT * FROM order_items WHERE orderId = ?', [order.id]);
  res.json(order);
});
app.get('/api/orders/track/:orderNumber', (req, res) => {
  const order = get('SELECT orderNumber,status,paymentStatus,updatedAt,totalAmount FROM orders WHERE orderNumber = ?', [req.params.orderNumber]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});
app.post('/api/orders/:id/accept', authRequired, roleRequired('admin','staff'), (req, res) => {
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'staff' && order.branchId !== req.user.branchId) return res.status(403).json({ error: 'Not your branch' });
  run(`UPDATE orders SET status='confirmed', acceptedAt=datetime('now') WHERE id=?`, [req.params.id]);
  const updated = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  // whatsapp hook
  try { whatsappHook('order_confirmed', { orderNumber: updated.orderNumber, totalAmount: String(updated.totalAmount) }, updated.customerPhone); } catch(e){}
  res.json(updated);
});
app.post('/api/orders/:id/reject', authRequired, roleRequired('admin','staff'), (req, res) => {
  const { reason } = req.body;
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'staff' && order.branchId !== req.user.branchId) return res.status(403).json({ error: 'Not your branch' });
  run(`UPDATE orders SET status='rejected', rejectedAt=datetime('now'), rejectionReason=? WHERE id=?`, [reason, req.params.id]);
  const updated = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  try { whatsappHook('order_rejected', { orderNumber: updated.orderNumber, reason }, updated.customerPhone); } catch(e){}
  res.json(updated);
});
app.patch('/api/orders/:id/status', authRequired, (req, res) => {
  const { status } = req.body;
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  try { scopeOrder(order, req.user); } catch (e) { return res.status(e.status||403).json({ error: e.message }); }
  if (req.user.role === 'delivery_partner' && !['out_for_delivery','delivered'].includes(status)) {
    return res.status(403).json({ error: 'Delivery partner limited statuses' });
  }
  let extra = '';
  if (status === 'delivered') extra = `, paymentStatus='paid'`;
  run(`UPDATE orders SET status=? ${extra}, updatedAt=datetime('now') WHERE id=?`, [status, req.params.id]);
  const updated = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  try {
    if (status === 'out_for_delivery') whatsappHook('order_out_for_delivery', { orderNumber: updated.orderNumber }, updated.customerPhone);
    if (status === 'delivered') whatsappHook('order_delivered', { orderNumber: updated.orderNumber }, updated.customerPhone);
  } catch(e){}
  res.json(updated);
});
app.post('/api/orders/:id/assign-delivery', authRequired, roleRequired('admin','staff'), (req, res) => {
  const { deliveryPartnerId } = req.body;
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const partner = get('SELECT * FROM users WHERE id = ? AND role = \'delivery_partner\'', [deliveryPartnerId]);
  if (!partner) return res.status(404).json({ error: 'Delivery partner not found' });
  run(`UPDATE orders SET deliveryPartnerId = ? WHERE id = ?`, [deliveryPartnerId, req.params.id]);
  res.json(get('SELECT * FROM orders WHERE id = ?', [req.params.id]));
});

// ---------- Payments ----------
app.post('/api/payments/create-order', authRequired, async (req, res) => {
  const { orderId, gateway, amount } = req.body;
  const order = get('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  try { scopeOrder(order, req.user); } catch (e) { return res.status(e.status||403).json({ error: e.message }); }
  if (order.paymentStatus === 'paid') return res.status(400).json({ error: 'Already paid' });
  const amountIn = Math.round(Number(amount) * 100);
  const receipt = 'rcp_' + order.orderNumber;
  let gatewayOrderId, meta = {};
  if (gateway === 'razorpay') {
    const keyId = process.env.RAZORPAY_KEY_ID, keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return res.status(501).json({ error: 'Razorpay not configured' });
    const rz = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const created = rz.orders.create({ amount: amountIn, currency: 'INR', receipt, notes: { orderId: order.id, orderNumber: order.orderNumber } });
    gatewayOrderId = created.id;
    meta.keyId = keyId;
  } else if (gateway === 'cashfree') {
    const base = process.env.CASHFREE_ENV === 'PROD' ? 'https://api.cashfree.com' : 'https://sandbox.cashfree.com';
    try {
      const r = await fetch(`${base}/pg/orders`, {
        method: 'POST',
        headers: {
          'X-Client-Id': process.env.CASHFREE_APP_ID || '',
          'X-Client-Secret': process.env.CASHFREE_SECRET_KEY || '',
          'X-Api-Version': '2023-08-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          order_amount: amountIn,
          order_currency: 'INR',
          order_id: receipt,
          customer_details: {
            customer_phone: order.customerPhone,
            customer_name: order.customerName,
            customer_email: '',
          },
          order_note: 'Order ' + order.orderNumber,
          return_url: PUBLIC_BASE_URL + '/payment/success',
        }),
      });
      if (!r.ok) {
        const t = await r.text();
        return res.status(502).json({ error: 'Cashfree order failed', detail: t });
      }
      const d = await r.json();
      gatewayOrderId = d.order_id || d.id;
      run(`INSERT INTO payments (id,orderId,gateway,gatewayOrderId,amount,currency,status) VALUES (?,?,?,?,?,'INR','pending')`,
        [uuidv4(), orderId, gateway, gatewayOrderId, Number(amount)]);
      res.json({ paymentId: gatewayOrderId, gatewayOrderId, amount: Number(amount), currency: 'INR', gateway, meta: { cfOrderId: gatewayOrderId } });
    } catch (e) {
      return res.status(502).json({ error: 'Cashfree error', detail: e.message });
    }
    return;
  } else {
    return res.status(400).json({ error: 'Unsupported gateway' });
  }
  run(`INSERT INTO payments (id,orderId,gateway,gatewayOrderId,amount,currency,status) VALUES (?,?,?,?,?,'INR','pending')`,
    [uuidv4(), orderId, gateway, gatewayOrderId, Number(amount)]);
  res.json({ paymentId: gatewayOrderId, gatewayOrderId, amount: Number(amount), currency: 'INR', gateway, meta });
});

function verifyRazorpaySig(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex') === signature;
}
function verifyCashfreeSig(rawBody, signature, timestamp) {
  const secret = process.env.CASHFREE_WEBHOOK_SECRET || '';
  return crypto.createHmac('sha256', secret).update(timestamp + rawBody).digest('hex') === signature;
}
function markPaid(gateway, gatewayOrderId, gatewayPaymentId, rawWebhook) {
  const payment = get('SELECT * FROM payments WHERE gatewayOrderId = ?', [gatewayOrderId]);
  if (!payment) return null;
  run(`UPDATE payments SET status='paid', gatewayPaymentId=?, verifiedAt=datetime('now'), rawWebhook=? WHERE id=?`,
    [gatewayPaymentId, rawWebhook, payment.id]);
  const order = get('SELECT * FROM orders WHERE id = ?', [payment.orderId]);
  if (order) {
    run(`UPDATE orders SET paymentStatus='paid', paymentId=? WHERE id=?`, [gatewayPaymentId, order.id]);
  }
  return { payment, order };
}

// webhooks need raw body (handled by bodyParser)
app.post('/webhooks/razorpay', (req, res) => {
  const sig = req.headers['x-razorpay-signature'] || '';
  if (!verifyRazorpaySig(req.rawBody ?? '', sig)) return res.status(401).json({ error: 'Invalid signature' });
  const payload = JSON.parse(req.rawBody ?? '{}');
  if (payload.event === 'payment.captured') {
    const p = payload.payload.payment.entity;
    const result = markPaid('razorpay', p.order_id, p.id, JSON.stringify(payload));
    return res.json({ ok: true, result });
  }
  res.json({ ok: true });
});
app.post('/webhooks/cashfree', (req, res) => {
  const sig = req.headers['x-webhook-signature'] || '';
  const ts = req.headers['x-webhook-timestamp'] || '';
  if (!verifyCashfreeSig(req.rawBody ?? '', sig, ts)) return res.status(401).json({ error: 'Invalid signature' });
  const payload = JSON.parse(req.rawBody ?? '{}');
  const orderId = payload.order?.order_id || payload.order_id;
  const paymentId = payload.payment?.payment_id || payload.payment_id;
  if (orderId) {
    const result = markPaid('cashfree', orderId, paymentId, JSON.stringify(payload));
    return res.json({ ok: true, result });
  }
  res.json({ ok: true });
});

// ---------- Invoices ----------
function invoiceNumber() {
  const s = get('SELECT * FROM invoice_settings WHERE id = 1');
  if (!s) return 'INV-1';
  const n = String(s.nextNumber).padStart(s.padding, '0');
  return `${s.prefix}-${n}`;
}
function nextInvoiceNumber() {
  run(`UPDATE invoice_settings SET nextNumber = nextNumber + 1 WHERE id = 1`);
}
app.get('/api/invoices/settings', (req, res) => {
  res.json(get('SELECT * FROM invoice_settings WHERE id = 1') || { prefix: 'INV', padding: 4, nextNumber: 1 });
});
app.post('/api/invoices/settings', authRequired, roleRequired('admin'), (req, res) => {
  const { prefix, padding, nextNumber } = req.body;
  run(`UPDATE invoice_settings SET prefix=COALESCE(?,prefix), padding=COALESCE(?,padding), nextNumber=COALESCE(?,nextNumber) WHERE id=1`,
    [prefix, padding, nextNumber]);
  res.json(get('SELECT * FROM invoice_settings WHERE id = 1'));
});
app.post('/api/invoices/generate/:orderId', authRequired, (req, res) => {
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.orderId]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  try { scopeOrder(order, req.user); } catch (e) { return res.status(e.status||403).json({ error: e.message }); }
  if (order.invoiceGenerated && order.invoiceNumber) {
    const inv = get('SELECT * FROM invoices WHERE orderId = ?', [order.id]);
    return res.json({ invoice: inv, pdfPath: inv ? inv.pdfPath : null, already: true });
  }
  const branch = get('SELECT * FROM branches WHERE id = ?', [order.branchId]);
  const items = all('SELECT * FROM order_items WHERE orderId = ?', [order.id]);
  const number = invoiceNumber();
  nextInvoiceNumber();
  const dir = path.resolve(process.cwd(), 'invoices');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `invoice_${number}.pdf`);
  const cgst = CGST_RATE/2, sgst = SGST_RATE/2;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);
    doc.on('error', reject);
    stream.on('finish', () => {
      const gstAmt = Math.round((Number(order.subtotal) * gstRate())/100 *100)/100;
      const cgstAmt = Math.round((gstAmt/2)*100)/100;
      const sgstAmt = Math.round((gstAmt/2)*100)/100;
      const total = Math.round((Number(order.subtotal) + gstAmt + Number(order.deliveryCharge))*100)/100;
      run(`INSERT INTO invoices (id,orderId,invoiceNumber,gstNumber,pdfPath) VALUES (?,?,?,?,?)`,
        [uuidv4(), order.id, number, branch ? branch.gstNumber : null, filePath]);
      run(`UPDATE orders SET invoiceNumber=?, invoiceGenerated=1 WHERE id=?`, [number, order.id]);
      resolve(res.json({ invoice: { invoiceNumber: number, pdfPath: filePath }, pdfPath: filePath }));
    });
    // PDF content
    doc.fontSize(20).fillColor('#111827').text('TAX INVOICE', 50, 40, { align: 'right' });
    doc.fontSize(13).text(branch ? branch.name : 'Restaurant', 50, 52);
    doc.fontSize(9).text(branch ? branch.address : '', 50, 68);
    doc.text(`GSTIN: ${branch ? branch.gstNumber : 'N/A'} | ${branch ? branch.phone : ''}`, 50, 80);
    doc.fontSize(10).text(`Invoice No: ${number}`, 50, 102);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 50, 114);
    doc.text(`Order: ${order.orderNumber}`, 50, 126);
    doc.text(`Payment: ${order.paymentMode} / ${order.paymentStatus}`, 50, 138);
    doc.fontSize(10).text('Bill To:', 50, 158);
    doc.text(order.customerName || 'Walk-in Customer', 50, 170);
    doc.text(order.customerPhone || '', 50, 182);
    doc.text(order.deliveryAddress || '', 50, 194);
    let y = 220;
    const tx = 50;
    doc.fontSize(9).text('#', tx, y, { width: 20 });
    doc.text('Item', tx+25, y, { width: 170 });
    doc.text('Qty', tx+200, y, { width: 30 });
    doc.text('Rate', tx+235, y, { width: 60 });
    doc.text('CGST', tx+300, y, { width: 45 });
    doc.text('SGST', tx+350, y, { width: 45 });
    doc.text('Amount', tx+400, y, { width: 70 }, { align: 'right' });
    doc.moveTo(tx, y+12).lineTo(550, y+12).stroke();
    y += 28;
    let sub=0, tcg=0, tsg=0;
    for (const it of items) {
      const amt = Number(it.price)*it.quantity;
      const cg = Math.round((amt*cgst)/100*100)/100;
      const sg = Math.round((amt*sgst)/100*100)/100;
      sub += amt; tcg += cg; tsg += sg;
      doc.fontSize(8).text(String(items.indexOf(it)+1), tx, y, { width: 20 });
      doc.text(it.name, tx+25, y, { width: 170 });
      doc.text(String(it.quantity), tx+200, y, { width: 30 });
      doc.text(Number(it.price).toFixed(2), tx+235, y, { width: 60 });
      doc.text(cg.toFixed(2), tx+300, y, { width: 45 });
      doc.text(sg.toFixed(2), tx+350, y, { width: 45 });
      doc.text(amt.toFixed(2), tx+400, y, { width: 70 }, { align: 'right' });
      y += 20;
    }
    doc.moveTo(tx, y).lineTo(550, y).stroke(); y += 12;
    const grand = Math.round((sub + tcg + tsg + Number(order.deliveryCharge))*100)/100;
    doc.fontSize(9).text('Subtotal', 400, y, { width: 100 }, { align: 'right' }); doc.text(sub.toFixed(2), 470, y, { width: 80 }, { align: 'right' }); y += 16;
    doc.text('Delivery', 400, y, { width: 100 }, { align: 'right' }); doc.text(Number(order.deliveryCharge).toFixed(2), 470, y, { width: 80 }, { align: 'right' }); y += 16;
    doc.text('CGST', 400, y, { width: 100 }, { align: 'right' }); doc.text(tcg.toFixed(2), 470, y, { width: 80 }, { align: 'right' }); y += 16;
    doc.text('SGST', 400, y, { width: 100 }, { align: 'right' }); doc.text(tsg.toFixed(2), 470, y, { width: 80 }, { align: 'right' }); y += 16;
    doc.fontSize(10).font('Helvetica-Bold').text('Grand Total', 400, y, { width: 100 }, { align: 'right' }); doc.text(grand.toFixed(2), 470, y, { width: 80 }, { align: 'right' });
    doc.fontSize(8).font('Helvetica').text('GST-compliant invoice generated by BTS (Module H).', 50, y + 40);
    doc.end();
  }).catch((e) => res.status(500).json({ error: e.message }));
});
app.get('/api/invoices/:orderId', authRequired, (req, res) => {
  const order = get('SELECT * FROM orders WHERE id = ?', [req.params.orderId]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  try { scopeOrder(order, req.user); } catch (e) { return res.status(e.status||403).json({ error: e.message }); }
  res.json(get('SELECT * FROM invoices WHERE orderId = ?', [order.id]));
});
app.get('/api/invoices/:orderId/pdf', (req, res) => {
  const inv = get('SELECT * FROM invoices WHERE orderId = ?', [req.params.orderId]);
  if (!inv || !inv.pdfPath || !fs.existsSync(inv.pdfPath)) return res.status(404).json({ error: 'Invoice PDF not found' });
  res.download(inv.pdfPath);
});

// ---------- Delivery ----------
app.get('/api/delivery/zones', (req, res) => {
  const { branchId } = req.query;
  const sql = branchId ? 'SELECT * FROM delivery_zones WHERE isActive=1 AND branchId=? ORDER BY name' : 'SELECT * FROM delivery_zones WHERE isActive=1 ORDER BY name';
  res.json(all(sql, branchId ? [branchId] : []));
});
app.post('/api/delivery/zones', authRequired, roleRequired('admin','staff'), (req, res) => {
  const { name, minOrder = 0, deliveryCharge = 0, estimatedMinutes, branchId } = req.body;
  if (!branchId) return res.status(400).json({ error: 'branchId required' });
  const id = uuidv4();
  run(`INSERT INTO delivery_zones (id,branchId,name,minOrder,deliveryCharge,estimatedMinutes,isActive) VALUES (?,?,?,?,?,?,1)`,
    [id, branchId, name, minOrder, deliveryCharge, estimatedMinutes ?? null]);
  res.status(201).json(get('SELECT * FROM delivery_zones WHERE id = ?', [id]));
});
app.get('/api/delivery/my-deliveries', authRequired, (req, res) => {
  if (req.user.role !== 'delivery_partner' && req.user.role !== 'admin') return res.status(403).json({ error: 'Delivery partners only' });
  let sql = 'SELECT * FROM orders WHERE 1=1'; const params = [];
  if (req.user.role === 'delivery_partner') { sql += ' AND deliveryPartnerId = ?'; params.push(req.user.sub); }
  sql += ' ORDER BY createdAt DESC';
  res.json(all(sql, params));
});

// ---------- WhatsApp hook ----------
function whatsappHook(templateKey, params, to) {
  if (!to) return;
  const cfg = get('SELECT * FROM whatsapp_config WHERE id = 1');
  const templates = cfg ? JSON.parse(JSON.stringify({
    order_confirmed: cfg.templateOrderConfirmed,
    order_rejected: cfg.templateOrderRejected,
    order_out_for_delivery: cfg.templateOrderOutForDelivery,
    order_delivered: cfg.templateOrderDelivered,
  })) : {};
  let text = templates[templateKey] || templateKey;
  for (const [k, v] of Object.entries(params)) text = text.replace(new RegExp('{{'+k+'}}','g'), v);
  const logDir = path.resolve(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
  fs.appendFileSync(path.join(logDir, 'whatsapp.log'), `[${new Date().toISOString()}] WHATSAPP to=${to} tpl=${templateKey} :: ${text}\n`);
}

app.listen(PORT, '0.0.0.0', () => console.log(`Module H backend listening on :${PORT}`));
