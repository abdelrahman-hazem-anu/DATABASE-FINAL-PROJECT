// C2 Search, C3 Cart, C4 Checkout, C5 Orders.
import { Router } from 'express';
import { pool, query } from '../db.js';
import { HttpError, handle, requireCustomer, number, luhnValid, cardType } from '../util.js';
import { cardHolderError, expiryError, streetError, cityError, COUNTRY } from '../../shared/rules.js';
import { emailNewOrder } from '../mail.js';

const router = Router();

/* ------------------------------------------------------------------ */
/* Catalogue                                                          */
/* ------------------------------------------------------------------ */
router.get('/catalog/meta', handle(async (req, res) => {
  const [families, houses, notes, audiences] = await Promise.all([
    query(`SELECT f.family_id, f.name, f.description, COUNT(p.product_id) AS products
             FROM scent_family f LEFT JOIN product p ON p.family_id = f.family_id AND p.is_active
            GROUP BY f.family_id ORDER BY f.name`),
    query(`SELECT s.supplier_id, s.name, s.city, s.country, COUNT(p.product_id) AS products
             FROM supplier s LEFT JOIN product p ON p.supplier_id = s.supplier_id AND p.is_active
            GROUP BY s.supplier_id ORDER BY s.name`),
    query(`SELECT n.note_id, n.name, COUNT(pn.product_id) AS products
             FROM note n LEFT JOIN product_note pn ON pn.note_id = n.note_id
            GROUP BY n.note_id ORDER BY n.name`),
    query(`SELECT audience, COUNT(*) AS products FROM product WHERE is_active
            GROUP BY audience ORDER BY FIELD(audience, 'Men', 'Women', 'Unisex')`),
  ]);
  res.json({
    families, houses, notes, audiences,
    concentrations: ['Eau de Cologne', 'Eau de Toilette', 'Eau de Parfum', 'Extrait de Parfum'],
  });
}));

/** Attach sizes and notes to a list of product rows. */
async function withDetails(products) {
  if (!products.length) return products;
  const ids = products.map(p => p.product_id);
  const [sizes, notes] = await Promise.all([
    query(`SELECT sku_id, product_id, size_ml, price, stock_qty, reorder_level, reorder_qty,
                  stock_status, pending_order_id
             FROM v_sku_stock WHERE product_id IN (?) ORDER BY size_ml`, [ids]),
    query(`SELECT pn.product_id, n.note_id, n.name, pn.layer
             FROM product_note pn JOIN note n ON n.note_id = pn.note_id
            WHERE pn.product_id IN (?)
            ORDER BY FIELD(pn.layer, 'top', 'heart', 'base'), n.name`, [ids]),
  ]);
  for (const p of products) {
    p.sizes = sizes.filter(s => s.product_id === p.product_id);
    p.notes = notes.filter(n => n.product_id === p.product_id).map(({ note_id, name, layer }) => ({ note_id, name, layer }));
  }
  return products;
}

const SORTS = {
  featured: 'sold_recent DESC, p.name',
  price_asc: 'from_price ASC, p.name',
  price_desc: 'from_price DESC, p.name',
  newest: 'p.launch_year DESC, p.name',
  name: 'p.name',
};

// Search and browse. Admins can also see retired products (?all=1).
router.get('/products', handle(async (req, res) => {
  const { q = '', family, house, audience, concentration, note, available, sort = 'featured', all } = req.query;
  const isAdmin = req.session.user?.role === 'admin';
  const where = [];
  const params = [];
  if (!(isAdmin && all === '1')) where.push('p.is_active');
  if (q.trim()) {
    const like = `%${q.trim()}%`;
    where.push(`(p.name LIKE ? OR sp.name LIKE ? OR f.name LIKE ? OR p.concentration LIKE ? OR p.description LIKE ?
                 OR EXISTS (SELECT 1 FROM product_note pn JOIN note n ON n.note_id = pn.note_id
                             WHERE pn.product_id = p.product_id AND n.name LIKE ?))`);
    params.push(like, like, like, like, like, like);
  }
  if (family) { where.push('p.family_id = ?'); params.push(Number(family)); }
  if (house) { where.push('p.supplier_id = ?'); params.push(Number(house)); }
  if (audience) { where.push('p.audience = ?'); params.push(String(audience)); }
  if (concentration) { where.push('p.concentration = ?'); params.push(concentration); }
  if (note) {
    where.push('EXISTS (SELECT 1 FROM product_note pn WHERE pn.product_id = p.product_id AND pn.note_id = ?)');
    params.push(Number(note));
  }
  const rows = await query(
    `SELECT p.product_id, p.name, p.concentration, p.audience, p.launch_year, p.accent_hex, p.is_active, p.description,
            sp.supplier_id, sp.name AS house, f.family_id, f.name AS family,
            MIN(s.price) AS from_price, SUM(s.stock_qty) AS total_stock,
            (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_item oi
               JOIN sku s2 ON s2.sku_id = oi.sku_id
               JOIN customer_order o ON o.order_id = oi.order_id
              WHERE s2.product_id = p.product_id AND o.placed_at >= NOW() - INTERVAL 90 DAY) AS sold_recent
       FROM product p
       JOIN supplier sp     ON sp.supplier_id = p.supplier_id
       JOIN scent_family f  ON f.family_id = p.family_id
       JOIN sku s           ON s.product_id = p.product_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      GROUP BY p.product_id
      ${available === '1' ? 'HAVING total_stock > 0' : ''}
      ORDER BY ${SORTS[sort] || SORTS.featured}`, params);
  res.json(await withDetails(rows));
}));

router.get('/products/:id', handle(async (req, res) => {
  const isAdmin = req.session.user?.role === 'admin';
  const [p] = await query(
    `SELECT p.*, sp.name AS house, sp.city AS house_city, sp.country AS house_country,
            f.name AS family, f.description AS family_description
       FROM product p
       JOIN supplier sp ON sp.supplier_id = p.supplier_id
       JOIN scent_family f ON f.family_id = p.family_id
      WHERE p.product_id = ?`, [Number(req.params.id)]);
  if (!p || (!p.is_active && !isAdmin)) throw new HttpError(404, 'We could not find that fragrance.');
  await withDetails([p]);
  const related = await withDetails(await query(
    `SELECT p.product_id, p.name, p.concentration, p.accent_hex, sp.name AS house, f.name AS family,
            (SELECT MIN(price) FROM sku WHERE product_id = p.product_id) AS from_price,
            (SELECT SUM(stock_qty) FROM sku WHERE product_id = p.product_id) AS total_stock
       FROM product p JOIN supplier sp ON sp.supplier_id = p.supplier_id
       JOIN scent_family f ON f.family_id = p.family_id
      WHERE p.is_active AND p.family_id = ? AND p.product_id <> ?
      ORDER BY p.name LIMIT 4`, [p.family_id, p.product_id]));
  res.json({ ...p, related });
}));

/* ------------------------------------------------------------------ */
/* Cart                                                               */
/* ------------------------------------------------------------------ */
async function loadCart(customerId) {
  const items = await query(
    `SELECT c.sku_id, c.quantity, s.size_ml, s.price, s.stock_qty, p.product_id, p.name, p.accent_hex,
            p.concentration, p.is_active, sp.name AS house, c.quantity * s.price AS line_total
       FROM cart_item c
       JOIN sku s ON s.sku_id = c.sku_id
       JOIN product p ON p.product_id = s.product_id
       JOIN supplier sp ON sp.supplier_id = p.supplier_id
      WHERE c.customer_id = ?
      ORDER BY c.added_at`, [customerId]);
  const subtotal = items.reduce((t, i) => t + Number(i.line_total), 0);
  return { items, subtotal: Math.round(subtotal * 100) / 100, count: items.reduce((t, i) => t + i.quantity, 0) };
}

router.get('/cart', requireCustomer, handle(async (req, res) => {
  res.json(await loadCart(req.session.user.id));
}));

// Add a bottle; adding the same size again raises the quantity (triggers T7/T8 check stock).
router.post('/cart', requireCustomer, handle(async (req, res) => {
  const sku = number(req.body, 'sku_id', 'Bottle size', { integer: true, min: 1 });
  const qty = number(req.body, 'quantity', 'Quantity', { integer: true, min: 1, max: 10 });
  await query(
    `INSERT INTO cart_item (customer_id, sku_id, quantity) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`, [req.session.user.id, sku, qty]);
  res.json(await loadCart(req.session.user.id));
}));

router.put('/cart/:sku', requireCustomer, handle(async (req, res) => {
  const qty = number(req.body, 'quantity', 'Quantity', { integer: true, min: 1, max: 10 });
  const r = await query('UPDATE cart_item SET quantity = ? WHERE customer_id = ? AND sku_id = ?',
    [qty, req.session.user.id, Number(req.params.sku)]);
  if (!r.affectedRows) throw new HttpError(404, 'That bottle is not in your bag.');
  res.json(await loadCart(req.session.user.id));
}));

router.delete('/cart/:sku', requireCustomer, handle(async (req, res) => {
  await query('DELETE FROM cart_item WHERE customer_id = ? AND sku_id = ?', [req.session.user.id, Number(req.params.sku)]);
  res.json(await loadCart(req.session.user.id));
}));

/* ------------------------------------------------------------------ */
/* Promo code preview (the real check happens in sp_checkout + T9)    */
/* ------------------------------------------------------------------ */
router.post('/promo/check', requireCustomer, handle(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) throw new HttpError(400, 'Enter a promo code.');
  const customerId = req.session.user.id;
  const [p] = await query(
    `SELECT pc.*, (SELECT COUNT(*) FROM customer_order o WHERE o.promo_id = pc.promo_id) AS used,
            (SELECT COUNT(*) FROM customer_order o WHERE o.promo_id = pc.promo_id AND o.customer_id = ?) AS used_by_me,
            NOW() BETWEEN pc.starts_at AND pc.ends_at AS in_window
       FROM promo_code pc WHERE pc.code = ?`, [customerId, code]);
  if (!p) throw new HttpError(404, 'That promo code does not exist.');
  if (!p.is_active) throw new HttpError(400, 'This promo code is switched off.');
  if (!p.in_window) throw new HttpError(400, 'This promo code is not valid on this date.');
  if (p.max_uses !== null && p.used >= p.max_uses) throw new HttpError(400, 'This promo code has reached its usage limit.');
  if (p.one_per_customer && p.used_by_me > 0) throw new HttpError(400, 'You have already used this promo code.');
  const { subtotal } = await loadCart(customerId);
  if (subtotal < p.min_order_total) throw new HttpError(400, `This promo code needs an order of at least ${p.min_order_total} EGP.`);
  const discount = p.discount_type === 'percent'
    ? Math.round(subtotal * p.discount_value) / 100
    : Math.min(p.discount_value, subtotal);
  res.json({ code: p.code, description: p.description, discount_type: p.discount_type, discount_value: p.discount_value, discount, subtotal, total: subtotal - discount });
}));

/* ------------------------------------------------------------------ */
/* Checkout: one transaction inside the stored procedure sp_checkout  */
/* ------------------------------------------------------------------ */
router.post('/checkout', requireCustomer, handle(async (req, res) => {
  const b = req.body;
  const cardNumber = String(b.card_number || '').replace(/[\s-]/g, '');
  const type = cardType(cardNumber);
  if (!/^\d+$/.test(cardNumber)) throw new HttpError(400, 'That card number is not valid. Check the digits.');
  if (cardNumber.length !== type.len) throw new HttpError(400, `A ${type.name} number has ${type.len} digits.`);
  if (!luhnValid(cardNumber)) throw new HttpError(400, 'That card number is not valid. Check the digits.');
  const check = msg => { if (msg) throw new HttpError(400, msg); };
  check(expiryError(b.expiry));
  if (!new RegExp(`^\\d{${type.cvc}}$`).test(String(b.cvc || ''))) throw new HttpError(400, `The security code is ${type.cvc} digits.`);
  check(cardHolderError(b.card_holder));
  check(streetError(b.street));
  check(cityError(b.city));
  const squeeze = v => String(v).trim().replace(/\s+/g, ' ');
  const holder = squeeze(b.card_holder), street = squeeze(b.street), city = squeeze(b.city);
  const country = COUNTRY; // the store only delivers inside Egypt
  const promo = String(b.promo_code || '').trim().toUpperCase() || null;

  const conn = await pool.getConnection();
  try {
    await conn.query('CALL sp_checkout(?, ?, ?, ?, ?, ?, ?, @order_id)',
      [req.session.user.id, promo, holder, cardNumber.slice(-4), street, city, country]);
    const [[{ order_id }]] = await conn.query('SELECT @order_id AS order_id');
    const [[order]] = await conn.query('SELECT * FROM v_order_total WHERE order_id = ?', [order_id]);
    res.status(201).json(order);
    emailNewOrder(order_id); // tell the admins; runs after the reply, never fails the order
  } finally {
    conn.release();
  }
}));

/* ------------------------------------------------------------------ */
/* Past orders                                                        */
/* ------------------------------------------------------------------ */
router.get('/orders', requireCustomer, handle(async (req, res) => {
  const orders = await query(
    `SELECT t.order_id, t.placed_at, t.items, t.subtotal, t.discount_amount, t.total, pc.code AS promo_code,
            o.ship_street, o.ship_city, o.ship_country, o.card_last4
       FROM v_order_total t
       JOIN customer_order o ON o.order_id = t.order_id
       LEFT JOIN promo_code pc ON pc.promo_id = t.promo_id
      WHERE t.customer_id = ?
      ORDER BY t.placed_at DESC`, [req.session.user.id]);
  if (orders.length) {
    const lines = await query(
      `SELECT oi.order_id, oi.sku_id, oi.quantity, oi.unit_price, s.size_ml, p.product_id, p.name, p.accent_hex, sp.name AS house
         FROM order_item oi JOIN sku s ON s.sku_id = oi.sku_id
         JOIN product p ON p.product_id = s.product_id
         JOIN supplier sp ON sp.supplier_id = p.supplier_id
        WHERE oi.order_id IN (?)`, [orders.map(o => o.order_id)]);
    for (const o of orders) o.lines = lines.filter(l => l.order_id === o.order_id);
  }
  res.json(orders);
}));

export default router;
