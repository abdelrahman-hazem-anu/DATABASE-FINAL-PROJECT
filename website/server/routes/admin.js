// Admin features: A1 Products, A2 Stock, A3 Supplier orders, A4 Promo codes, A5 Reports.
import { Router } from 'express';
import { query, transaction } from '../db.js';
import { HttpError, handle, requireAdmin, text, number } from '../util.js';
import { emailError, cleanEmail, nameError, cleanName } from '../../shared/rules.js';

const router = Router();
router.use('/admin', requireAdmin);

const CONCENTRATIONS = ['Eau de Cologne', 'Eau de Toilette', 'Eau de Parfum', 'Extrait de Parfum'];
const LAYERS = ['top', 'heart', 'base'];
const fail = msg => { if (msg) throw new HttpError(400, msg); };
const NOTE_RE = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;
const PLACE_RE = /^[\p{L}\p{M}]+(?:[ '’.-]+[\p{L}\p{M}]+)*$/u;
const titleCase = v => v.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
// A real date and time, as the datetime-local field sends it: 2026-12-31T23:59 (seconds optional).
function readDateTime(b, key, label) {
  const v = text(b, key, label, { max: 25 });
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(v);
  const d = m && new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  if (!m || d.getFullYear() !== +m[1] || d.getMonth() !== m[2] - 1 || d.getDate() !== +m[3] || +m[4] > 23 || +m[5] > 59)
    throw new HttpError(400, `${label} is not a real date and time.`);
  if (+m[1] < 2020 || +m[1] > new Date().getFullYear() + 5) throw new HttpError(400, `${label} must be within the next five years.`);
  return { sql: `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] || '00'}`, date: d };
}

/* ------------------------------------------------------------------ */
/* Overview                                                           */
/* ------------------------------------------------------------------ */
router.get('/admin/overview', handle(async (req, res) => {
  const [[k]] = [await query(
    `SELECT
       (SELECT COALESCE(SUM(total), 0) FROM v_order_total WHERE DATE(placed_at) = CURDATE()) AS sales_today,
       (SELECT COUNT(*) FROM customer_order WHERE DATE(placed_at) = CURDATE()) AS orders_today,
       (SELECT COALESCE(SUM(total), 0) FROM v_order_total
         WHERE placed_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS sales_month,
       (SELECT COALESCE(SUM(total), 0) FROM v_order_total
         WHERE placed_at >= DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%Y-%m-01')
           AND placed_at <  DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS sales_prev_month,
       (SELECT COUNT(*) FROM customer_order
         WHERE placed_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS orders_month,
       (SELECT COUNT(*) FROM v_sku_stock WHERE stock_status <> 'ok' AND is_active) AS low_stock,
       (SELECT COUNT(*) FROM supplier_order WHERE status = 'pending') AS pending_supplier_orders,
       (SELECT COUNT(*) FROM customer) AS customers`)];
  const daily = await query(
    `SELECT DATE_FORMAT(d.day, '%Y-%m-%d') AS day, COALESCE(SUM(t.total), 0) AS total, COUNT(t.order_id) AS orders
       FROM (SELECT CURDATE() - INTERVAL n DAY AS day
               FROM (SELECT a.n + b.n * 10 AS n FROM
                      (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) a,
                      (SELECT 0 n UNION SELECT 1 UNION SELECT 2) b) nums
              WHERE n < 30) d
       LEFT JOIN v_order_total t ON DATE(t.placed_at) = d.day
      GROUP BY d.day ORDER BY d.day`);
  const recent = await query(
    `SELECT t.order_id, t.placed_at, t.total, t.items, a.first_name, a.last_name, pc.code AS promo_code
       FROM v_order_total t JOIN account a ON a.account_id = t.customer_id
       LEFT JOIN promo_code pc ON pc.promo_id = t.promo_id
      ORDER BY t.placed_at DESC LIMIT 6`);
  const low = await query(
    `SELECT sku_id, product_name, house, size_ml, stock_qty, reorder_level, stock_status, pending_order_id
       FROM v_sku_stock WHERE stock_status <> 'ok' AND is_active ORDER BY stock_qty, product_name`);
  res.json({ kpi: k, daily, recent, low });
}));

/* ------------------------------------------------------------------ */
/* A1 Products                                                        */
/* ------------------------------------------------------------------ */
router.get('/admin/products/:id', handle(async (req, res) => {
  const id = Number(req.params.id);
  const [p] = await query('SELECT * FROM product WHERE product_id = ?', [id]);
  if (!p) throw new HttpError(404, 'Product not found.');
  p.sizes = await query(
    `SELECT s.sku_id, s.size_ml, s.price, s.stock_qty, s.reorder_level, s.reorder_qty,
            (SELECT COUNT(*) FROM order_item oi WHERE oi.sku_id = s.sku_id) AS times_sold
       FROM sku s WHERE s.product_id = ? ORDER BY s.size_ml`, [id]);
  p.notes = await query(
    `SELECT n.name, pn.layer FROM product_note pn JOIN note n ON n.note_id = pn.note_id
      WHERE pn.product_id = ? ORDER BY FIELD(pn.layer, 'top', 'heart', 'base'), n.name`, [id]);
  res.json(p);
}));

function readProduct(b) {
  const p = {
    name: text(b, 'name', 'Name', { max: 80 }),
    supplier_id: number(b, 'supplier_id', 'House / supplier', { integer: true, min: 1 }),
    family_id: number(b, 'family_id', 'Scent family', { integer: true, min: 1 }),
    concentration: text(b, 'concentration', 'Concentration', { max: 20 }),
    audience: text(b, 'audience', 'Made for', { required: false, max: 6 }) || 'Unisex',
    launch_year: number(b, 'launch_year', 'Launch year', { integer: true, min: 1900, max: new Date().getFullYear() + 1 }),
    description: text(b, 'description', 'Description', { max: 600 }).replace(/\s+/g, ' '),
    accent_hex: (text(b, 'accent_hex', 'Colour', { required: false, max: 7 }) || '#7A1E3A').toUpperCase(),
  };
  p.name = p.name.replace(/\s+/g, ' ');
  if (!/\p{L}/u.test(p.name)) throw new HttpError(400, 'The name needs at least one letter.');
  if (p.description.length < 20) throw new HttpError(400, 'The description needs at least 20 characters.');
  if (!/^#[0-9A-F]{6}$/.test(p.accent_hex)) throw new HttpError(400, 'Colour must look like #7A1E3A.');
  if (!CONCENTRATIONS.includes(p.concentration)) throw new HttpError(400, 'Pick a concentration from the list.');
  if (!['Men', 'Women', 'Unisex'].includes(p.audience)) throw new HttpError(400, 'Choose Men, Women or Unisex.');
  const notes = Array.isArray(b.notes) ? b.notes : [];
  if (notes.length > 30) throw new HttpError(400, 'Keep it to 30 notes or fewer.');
  p.notes = [];
  const seen = new Set();
  for (const n of notes) {
    const name = String(n?.name ?? '').trim().replace(/\s+/g, ' ');
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) throw new HttpError(400, `The note “${name}” is listed twice.`);
    if (!LAYERS.includes(n.layer)) throw new HttpError(400, `Choose top, heart or base for “${name}”.`);
    if (name.length > 40) throw new HttpError(400, `The note “${name}” is too long.`);
    if (!NOTE_RE.test(name) || name.replace(/[^\p{L}]/gu, '').length < 2)
      throw new HttpError(400, `The note “${name}” can only use letters, spaces, hyphens and apostrophes.`);
    seen.add(key);
    p.notes.push({ name: titleCase(name), layer: n.layer });
  }
  if (!p.notes.length) throw new HttpError(400, 'Add at least one note.');
  return p;
}

function readSize(s, i) {
  const label = `Size ${i + 1}`;
  if (!s || typeof s !== 'object') throw new HttpError(400, `${label} is missing.`);
  const size = {
    sku_id: s.sku_id ? number(s, 'sku_id', label, { integer: true, min: 1 }) : null,
    size_ml: number(s, 'size_ml', `${label}: bottle size`, { integer: true, min: 2, max: 500 }),
    price: number(s, 'price', `${label}: price`, { min: 0.01, max: 1e7 }),
    stock_qty: s.sku_id ? null : number(s, 'stock_qty', `${label}: opening stock`, { integer: true, min: 0, max: 100000 }),
    reorder_level: number(s, 'reorder_level', `${label}: reorder level`, { integer: true, min: 0, max: 100000 }),
    reorder_qty: number(s, 'reorder_qty', `${label}: reorder quantity`, { integer: true, min: 1, max: 1000 }),
  };
  if (!/^\d+(\.\d{1,2})?$/.test(String(s.price).trim())) throw new HttpError(400, `${label}: price can have at most 2 decimals.`);
  return size;
}

function checkSizes(sizes) {
  const ml = sizes.map(s => s.size_ml);
  const twice = ml.find((v, i) => ml.indexOf(v) !== i);
  if (twice) throw new HttpError(400, `The ${twice} ml size is listed twice.`);
  if (sizes.length > 8) throw new HttpError(400, 'Keep it to 8 bottle sizes or fewer.');
  return sizes;
}

/** The house and scent family must exist; checked before the product row is written. */
async function checkRefs(conn, p) {
  const [[s]] = await conn.query('SELECT 1 AS ok FROM supplier WHERE supplier_id = ?', [p.supplier_id]);
  if (!s) throw new HttpError(400, 'Pick a house / supplier from the list.');
  const [[f]] = await conn.query('SELECT 1 AS ok FROM scent_family WHERE family_id = ?', [p.family_id]);
  if (!f) throw new HttpError(400, 'Pick a scent family from the list.');
}

async function saveNotes(conn, productId, notes) {
  await conn.query('DELETE FROM product_note WHERE product_id = ?', [productId]);
  for (const n of notes) {
    await conn.query('INSERT IGNORE INTO note (name) VALUES (?)', [n.name]);
    const [[{ note_id }]] = await conn.query('SELECT note_id FROM note WHERE name = ?', [n.name]);
    await conn.query('INSERT INTO product_note (product_id, note_id, layer) VALUES (?, ?, ?)', [productId, note_id, n.layer]);
  }
}

// Add a product with its notes and sizes: one transaction.
router.post('/admin/products', handle(async (req, res) => {
  const p = readProduct(req.body);
  const sizes = checkSizes((Array.isArray(req.body.sizes) ? req.body.sizes : []).map(readSize));
  if (!sizes.length) throw new HttpError(400, 'Add at least one bottle size.');
  const id = await transaction(async conn => {
    await checkRefs(conn, p);
    const [r] = await conn.query(
      `INSERT INTO product (name, supplier_id, family_id, concentration, audience, launch_year, description, accent_hex)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.name, p.supplier_id, p.family_id, p.concentration, p.audience, p.launch_year, p.description, p.accent_hex]);
    await saveNotes(conn, r.insertId, p.notes);
    for (const s of sizes) {
      await conn.query(
        `INSERT INTO sku (product_id, size_ml, price, stock_qty, reorder_level, reorder_qty) VALUES (?, ?, ?, ?, ?, ?)`,
        [r.insertId, s.size_ml, s.price, s.stock_qty, s.reorder_level, s.reorder_qty]);
    }
    return r.insertId;
  });
  res.status(201).json({ product_id: id });
}));

// Update a product. Existing sizes keep their stock (stock only changes
// through sales and confirmed supplier orders); new sizes can be added.
router.put('/admin/products/:id', handle(async (req, res) => {
  const id = Number(req.params.id);
  const p = readProduct(req.body);
  const sizes = checkSizes((Array.isArray(req.body.sizes) ? req.body.sizes : []).map(readSize));
  await transaction(async conn => {
    await checkRefs(conn, p);
    const [r] = await conn.query(
      `UPDATE product SET name = ?, supplier_id = ?, family_id = ?, concentration = ?, audience = ?, launch_year = ?,
              description = ?, accent_hex = ? WHERE product_id = ?`,
      [p.name, p.supplier_id, p.family_id, p.concentration, p.audience, p.launch_year, p.description, p.accent_hex, id]);
    if (!r.affectedRows) throw new HttpError(404, 'Product not found.');
    await saveNotes(conn, id, p.notes);
    for (const s of sizes) {
      if (s.sku_id) {
        const [u] = await conn.query(
          `UPDATE sku SET size_ml = ?, price = ?, reorder_level = ?, reorder_qty = ? WHERE sku_id = ? AND product_id = ?`,
          [s.size_ml, s.price, s.reorder_level, s.reorder_qty, s.sku_id, id]);
        if (!u.affectedRows) throw new HttpError(400, `The ${s.size_ml} ml size does not belong to this product.`);
      } else {
        await conn.query(
          `INSERT INTO sku (product_id, size_ml, price, stock_qty, reorder_level, reorder_qty) VALUES (?, ?, ?, ?, ?, ?)`,
          [id, s.size_ml, s.price, s.stock_qty, s.reorder_level, s.reorder_qty]);
      }
    }
  });
  res.json({ product_id: id });
}));

router.patch('/admin/products/:id/active', handle(async (req, res) => {
  if (typeof req.body.is_active !== 'boolean') throw new HttpError(400, 'is_active must be true or false.');
  const r = await query('UPDATE product SET is_active = ? WHERE product_id = ?', [req.body.is_active ? 1 : 0, Number(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true });
}));

/* Suppliers (needed to add products) */
router.get('/admin/suppliers', handle(async (req, res) => {
  res.json(await query(
    `SELECT s.*, COUNT(p.product_id) AS products
       FROM supplier s LEFT JOIN product p ON p.supplier_id = s.supplier_id
      GROUP BY s.supplier_id ORDER BY s.name`));
}));

router.post('/admin/suppliers', handle(async (req, res) => {
  const b = req.body;
  // A supplier writes from its own company domain, so any well-formed address is fine here.
  const check = fail;
  check(emailError(b.email, { customer: false }));
  check(nameError(b.contact_name, 'Contact name'));
  const name = text(b, 'name', 'Name', { max: 80 }).replace(/\s+/g, ' ');
  if (name.length < 2 || !/\p{L}/u.test(name)) throw new HttpError(400, 'The supplier name needs at least 2 characters, with letters.');
  const place = (key, label) => {
    const v = text(b, key, label, { max: 60 }).replace(/\s+/g, ' ');
    if (!PLACE_RE.test(v) || v.length < 2) throw new HttpError(400, `${label} can only use letters, spaces, dots, hyphens and apostrophes.`);
    return v;
  };
  const city = place('city', 'City'), country = place('country', 'Country');
  const phone = text(b, 'phone', 'Phone', { max: 20 });
  if (!/^\+\d{1,3}(?: ?\d){6,14}$/.test(phone)) throw new HttpError(400, 'Enter the supplier phone in international form, e.g. +33 1 44 55 62 00.');
  const [r] = [await query(
    `INSERT INTO supplier (name, city, country, contact_name, email, phone, lead_days) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [name, city, country,
     cleanName(b.contact_name), cleanEmail(b.email), phone,
     number(b, 'lead_days', 'Lead time', { integer: true, min: 1, max: 90 })])];
  res.status(201).json({ supplier_id: r.insertId });
}));

/* ------------------------------------------------------------------ */
/* A2 Stock and A3 Supplier orders                                    */
/* ------------------------------------------------------------------ */
router.get('/admin/stock', handle(async (req, res) => {
  const { status, q = '' } = req.query;
  const where = ['v.is_active'];
  const params = [];
  if (status && status !== 'all') { where.push(status === 'attention' ? "v.stock_status <> 'ok'" : 'v.stock_status = ?'); if (status !== 'attention') params.push(status); }
  if (q.trim()) { where.push('(v.product_name LIKE ? OR v.house LIKE ?)'); params.push(`%${q.trim()}%`, `%${q.trim()}%`); }
  res.json(await query(
    `SELECT v.*, so.quantity AS pending_qty, so.placed_at AS pending_since,
            (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_item oi JOIN customer_order o ON o.order_id = oi.order_id
              WHERE oi.sku_id = v.sku_id AND o.placed_at >= NOW() - INTERVAL 30 DAY) AS sold_30d
       FROM v_sku_stock v
       LEFT JOIN supplier_order so ON so.supplier_order_id = v.pending_order_id
      WHERE ${where.join(' AND ')}
      ORDER BY FIELD(v.stock_status, 'out', 'low', 'ok'), v.stock_qty / GREATEST(v.reorder_level, 1), v.product_name`, params));
}));

router.get('/admin/supplier-orders', handle(async (req, res) => {
  const { status = 'pending' } = req.query;
  res.json(await query(
    `SELECT so.*, s.size_ml, p.name AS product_name, p.accent_hex, sp.name AS supplier, sp.lead_days, sp.email AS supplier_email,
            s.stock_qty, s.reorder_level,
            CONCAT(pa.first_name, ' ', pa.last_name) AS placed_by_name,
            CONCAT(ra.first_name, ' ', ra.last_name) AS resolved_by_name,
            DATEDIFF(NOW(), so.placed_at) AS age_days
       FROM supplier_order so
       JOIN sku s ON s.sku_id = so.sku_id
       JOIN product p ON p.product_id = s.product_id
       JOIN supplier sp ON sp.supplier_id = p.supplier_id
       LEFT JOIN account pa ON pa.account_id = so.placed_by
       LEFT JOIN account ra ON ra.account_id = so.resolved_by
      ${status === 'all' ? '' : 'WHERE so.status = ?'}
      ORDER BY so.placed_at DESC`, status === 'all' ? [] : [status]));
}));

// Reorder by hand (T4 refuses if one is already pending for that size).
router.post('/admin/supplier-orders', handle(async (req, res) => {
  const sku = number(req.body, 'sku_id', 'Bottle size', { integer: true, min: 1 });
  const qty = number(req.body, 'quantity', 'Quantity', { integer: true, min: 1, max: 1000 });
  const r = await query('INSERT INTO supplier_order (sku_id, quantity, placed_by) VALUES (?, ?, ?)', [sku, qty, req.session.user.id]);
  res.status(201).json({ supplier_order_id: r.insertId });
}));

// Delivery arrived: confirming adds the bottles to stock (trigger T6).
router.post('/admin/supplier-orders/:id/:action(confirm|cancel)', handle(async (req, res) => {
  const status = req.params.action === 'confirm' ? 'confirmed' : 'cancelled';
  const r = await query('UPDATE supplier_order SET status = ?, resolved_by = ? WHERE supplier_order_id = ?',
    [status, req.session.user.id, Number(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Supplier order not found.');
  const [so] = await query(
    `SELECT so.status, so.quantity, s.stock_qty, p.name, s.size_ml FROM supplier_order so
       JOIN sku s ON s.sku_id = so.sku_id JOIN product p ON p.product_id = s.product_id
      WHERE so.supplier_order_id = ?`, [Number(req.params.id)]);
  res.json(so);
}));

/* ------------------------------------------------------------------ */
/* A4 Promo codes                                                     */
/* ------------------------------------------------------------------ */
router.get('/admin/promos', handle(async (req, res) => {
  res.json(await query(
    `SELECT pc.*, u.times_used, u.customers, u.discount_given, u.revenue,
            CASE WHEN NOT pc.is_active THEN 'paused'
                 WHEN NOW() < pc.starts_at THEN 'scheduled'
                 WHEN NOW() > pc.ends_at THEN 'expired'
                 WHEN pc.max_uses IS NOT NULL AND u.times_used >= pc.max_uses THEN 'used up'
                 ELSE 'live' END AS state
       FROM promo_code pc JOIN v_promo_usage u ON u.promo_id = pc.promo_id
      ORDER BY FIELD(state, 'live', 'scheduled', 'used up', 'paused', 'expired'), pc.ends_at DESC`));
}));

function readPromo(b) {
  const code = text(b, 'code', 'Code', { max: 20 }).toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new HttpError(400, 'Codes use 3–20 capital letters or digits, no spaces.');
  const type = b.discount_type;
  if (!['percent', 'fixed'].includes(type)) throw new HttpError(400, 'Discount type must be percent or fixed.');
  const value = number(b, 'discount_value', 'Discount', type === 'percent' ? { integer: true, min: 1, max: 90 } : { min: 1, max: 1e6 });
  const start = readDateTime(b, 'starts_at', 'Start date');
  const end = readDateTime(b, 'ends_at', 'End date');
  if (end.date <= start.date) throw new HttpError(400, 'The end date must be after the start date.');
  const description = text(b, 'description', 'Description', { max: 160 }).replace(/\s+/g, ' ');
  if (description.length < 5) throw new HttpError(400, 'The description needs at least 5 characters.');
  const min = number(b, 'min_order_total', 'Minimum order', { required: false, min: 0, max: 1e7 }) ?? 0;
  if (type === 'fixed' && min < value) throw new HttpError(400, 'A fixed discount needs a minimum order at least as large as the discount.');
  return {
    code, type, value, starts: start.sql, ends: end.sql, description, min,
    max: number(b, 'max_uses', 'Usage limit', { required: false, integer: true, min: 1, max: 1e6 }),
    once: b.one_per_customer ? 1 : 0,
  };
}

router.post('/admin/promos', handle(async (req, res) => {
  const p = readPromo(req.body);
  const r = await query(
    `INSERT INTO promo_code (code, description, discount_type, discount_value, min_order_total, max_uses, one_per_customer, starts_at, ends_at, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.code, p.description, p.type, p.value, p.min, p.max, p.once, p.starts, p.ends, req.session.user.id]);
  res.status(201).json({ promo_id: r.insertId });
}));

router.put('/admin/promos/:id', handle(async (req, res) => {
  const p = readPromo(req.body);
  const r = await query(
    `UPDATE promo_code SET code = ?, description = ?, discount_type = ?, discount_value = ?, min_order_total = ?,
            max_uses = ?, one_per_customer = ?, starts_at = ?, ends_at = ? WHERE promo_id = ?`,
    [p.code, p.description, p.type, p.value, p.min, p.max, p.once, p.starts, p.ends, Number(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Promo code not found.');
  res.json({ ok: true });
}));

router.patch('/admin/promos/:id/active', handle(async (req, res) => {
  if (typeof req.body.is_active !== 'boolean') throw new HttpError(400, 'is_active must be true or false.');
  const r = await query('UPDATE promo_code SET is_active = ? WHERE promo_id = ?', [req.body.is_active ? 1 : 0, Number(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Promo code not found.');
  res.json({ ok: true });
}));

/* ------------------------------------------------------------------ */
/* A5 Reports                                                         */
/* ------------------------------------------------------------------ */
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

router.get('/admin/reports', handle(async (req, res) => {
  const day = isDate(req.query.day) ? req.query.day : null;
  const months = Math.min(Math.max(Number(req.query.months) || 3, 1), 12);

  const [prevMonth] = await query(
    `SELECT DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%M %Y') AS label,
            COUNT(*) AS orders, COALESCE(SUM(items), 0) AS bottles,
            COALESCE(SUM(subtotal), 0) AS gross, COALESCE(SUM(discount_amount), 0) AS discounts, COALESCE(SUM(total), 0) AS total
       FROM v_order_total
      WHERE placed_at >= DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%Y-%m-01')
        AND placed_at <  DATE_FORMAT(CURDATE(), '%Y-%m-01')`);
  const [dayRow] = await query(
    `SELECT DATE_FORMAT(COALESCE(?, CURDATE()), '%W %e %M %Y') AS label,
            COUNT(*) AS orders, COALESCE(SUM(items), 0) AS bottles,
            COALESCE(SUM(subtotal), 0) AS gross, COALESCE(SUM(discount_amount), 0) AS discounts, COALESCE(SUM(total), 0) AS total
       FROM v_order_total WHERE DATE(placed_at) = COALESCE(?, CURDATE())`, [day, day]);
  const byMonth = await query(
    `SELECT DATE_FORMAT(placed_at, '%Y-%m') AS month, DATE_FORMAT(MIN(placed_at), '%b') AS label,
            COUNT(*) AS orders, SUM(total) AS total, SUM(discount_amount) AS discounts
       FROM v_order_total
      WHERE placed_at >= DATE_FORMAT(CURDATE() - INTERVAL 6 MONTH, '%Y-%m-01')
      GROUP BY month ORDER BY month`);
  const topCustomers = await query(
    `SELECT a.account_id, a.first_name, a.last_name, a.email, c.city,
            COUNT(*) AS orders, SUM(t.total) AS spent, MAX(t.placed_at) AS last_order
       FROM v_order_total t
       JOIN account a  ON a.account_id = t.customer_id
       JOIN customer c ON c.customer_id = t.customer_id
      WHERE t.placed_at >= NOW() - INTERVAL ? MONTH
      GROUP BY a.account_id
      ORDER BY spent DESC LIMIT 5`, [months]);
  const bestSellers = await query(
    `SELECT p.product_id, p.name, p.accent_hex, sp.name AS house, f.name AS family,
            SUM(oi.quantity) AS bottles, SUM(oi.quantity * oi.unit_price) AS revenue,
            COUNT(DISTINCT o.customer_id) AS buyers
       FROM order_item oi
       JOIN customer_order o ON o.order_id = oi.order_id
       JOIN sku s ON s.sku_id = oi.sku_id
       JOIN product p ON p.product_id = s.product_id
       JOIN supplier sp ON sp.supplier_id = p.supplier_id
       JOIN scent_family f ON f.family_id = p.family_id
      WHERE o.placed_at >= NOW() - INTERVAL ? MONTH
      GROUP BY p.product_id
      ORDER BY bottles DESC, revenue DESC LIMIT 10`, [months]);
  const pending = await query(
    `SELECT so.supplier_order_id, so.quantity, so.placed_at, DATEDIFF(NOW(), so.placed_at) AS age_days,
            p.name AS product_name, s.size_ml, s.stock_qty, sp.name AS supplier, sp.lead_days,
            IF(so.placed_by IS NULL, 'Automatic', CONCAT(a.first_name, ' ', a.last_name)) AS placed_by_name
       FROM supplier_order so
       JOIN sku s ON s.sku_id = so.sku_id
       JOIN product p ON p.product_id = s.product_id
       JOIN supplier sp ON sp.supplier_id = p.supplier_id
       LEFT JOIN account a ON a.account_id = so.placed_by
      WHERE so.status = 'pending'
      ORDER BY so.placed_at`);
  const promoUsage = await query(
    `SELECT u.*, pc.description FROM v_promo_usage u JOIN promo_code pc ON pc.promo_id = u.promo_id
      ORDER BY u.times_used DESC, u.code`);
  const reorders = await query(
    `SELECT p.name AS product_name, s.size_ml, COUNT(*) AS times_reordered, SUM(so.quantity) AS bottles
       FROM supplier_order so JOIN sku s ON s.sku_id = so.sku_id JOIN product p ON p.product_id = s.product_id
      WHERE so.status = 'confirmed'
      GROUP BY so.sku_id ORDER BY times_reordered DESC, p.name LIMIT 10`);
  res.json({ months, day: day || null, prevMonth, dayRow, byMonth, topCustomers, bestSellers, pending, promoUsage, reorders });
}));

export default router;
