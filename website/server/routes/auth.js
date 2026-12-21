// C1 Account: sign up, log in, log out, update information.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, transaction } from '../db.js';
import { HttpError, handle, requireLogin } from '../util.js';
import { emailError, cleanEmail, nameError, cleanName, phoneError, cleanPhone, streetError, cityError, passwordError, COUNTRY } from '../../shared/rules.js';

// The sample admins in database_DML.sql (account_id 1 and 2) have public passwords (README), so the
// live site refuses them. They are found by their fixed id, which an edit to the account cannot change.
const LIVE = process.env.NODE_ENV === 'production';
const SAMPLE_ADMIN_IDS = new Set([1, 2]);
const isDemoAdmin = acc => acc.role === 'admin' && SAMPLE_ADMIN_IDS.has(Number(acc.account_id));

const router = Router();

async function loadMe(accountId) {
  const [me] = await query(
    `SELECT a.account_id, a.email, a.role, a.first_name, a.last_name, a.created_at,
            c.phone, c.street, c.city, c.country
       FROM account a LEFT JOIN customer c ON c.customer_id = a.account_id
      WHERE a.account_id = ?`, [accountId]);
  return me || null;
}

// Every field is checked with the shared rules (shared/rules.js), the same ones the forms use.
const check = msg => { if (msg) throw new HttpError(400, msg); };

// Customers must use a real email provider (Gmail, Yahoo, ...). Admin accounts are made by the shop
// and may keep a staff address, so the provider rule applies to customers only.
function readProfile(body, { customer }) {
  check(emailError(body.email, { customer }));
  check(nameError(body.first_name, 'First name'));
  check(nameError(body.last_name, 'Last name'));
  return { email: cleanEmail(body.email), first_name: cleanName(body.first_name), last_name: cleanName(body.last_name) };
}
function readCustomer(body) {
  check(phoneError(body.phone));
  check(streetError(body.street));
  check(cityError(body.city));
  return { phone: cleanPhone(body.phone), street: String(body.street).trim().replace(/\s+/g, ' '), city: String(body.city).trim(), country: COUNTRY };
}
function readPassword(body, key = 'password', email = '') {
  const pw = typeof body[key] === 'string' ? body[key] : '';
  check(passwordError(pw, email));
  return pw;
}

// Sign up: the account row and the customer row are written in one transaction.
router.post('/auth/signup', handle(async (req, res) => {
  const p = readProfile(req.body, { customer: true });
  const c = readCustomer(req.body);
  const hash = await bcrypt.hash(readPassword(req.body, 'password', p.email), 10);
  const id = await transaction(async conn => {
    const [r] = await conn.query(
      `INSERT INTO account (email, password_hash, role, first_name, last_name) VALUES (?, ?, 'customer', ?, ?)`,
      [p.email, hash, p.first_name, p.last_name]);
    await conn.query(
      `INSERT INTO customer (customer_id, phone, street, city, country) VALUES (?, ?, ?, ?, ?)`,
      [r.insertId, c.phone, c.street, c.city, c.country]);
    return r.insertId;
  });
  req.session.user = { id, role: 'customer' };
  res.status(201).json(await loadMe(id));
}));

router.post('/auth/login', handle(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const [acc] = await query('SELECT account_id, role, password_hash FROM account WHERE email = ?', [email]);
  if (!acc || !(await bcrypt.compare(password, acc.password_hash))) {
    throw new HttpError(401, 'Email or password is not right.');
  }
  if (LIVE && isDemoAdmin(acc)) {
    throw new HttpError(403, 'The sample admin accounts work only on a local copy of Maison.');
  }
  // New session id on login (prevents session fixation).
  await new Promise((ok, fail) => req.session.regenerate(err => (err ? fail(err) : ok())));
  req.session.user = { id: acc.account_id, role: acc.role };
  res.json(await loadMe(acc.account_id));
}));

router.post('/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get('/auth/me', handle(async (req, res) => {
  res.json(req.session.user ? await loadMe(req.session.user.id) : null);
}));

// Update profile: account + customer details change together or not at all.
router.put('/account', requireLogin, handle(async (req, res) => {
  const { id, role } = req.session.user;
  const p = readProfile(req.body, { customer: role === 'customer' });
  const c = role === 'customer' ? readCustomer(req.body) : null;
  await transaction(async conn => {
    await conn.query('UPDATE account SET email = ?, first_name = ?, last_name = ? WHERE account_id = ?',
      [p.email, p.first_name, p.last_name, id]);
    if (c) {
      await conn.query('UPDATE customer SET phone = ?, street = ?, city = ?, country = ? WHERE customer_id = ?',
        [c.phone, c.street, c.city, c.country, id]);
    }
  });
  res.json(await loadMe(id));
}));

router.put('/account/password', requireLogin, handle(async (req, res) => {
  const [acc] = await query('SELECT email, password_hash FROM account WHERE account_id = ?', [req.session.user.id]);
  if (!(await bcrypt.compare(String(req.body.current || ''), acc.password_hash))) {
    throw new HttpError(400, 'Your current password is not right.');
  }
  const hash = await bcrypt.hash(readPassword(req.body, 'next', acc.email), 10);
  await query('UPDATE account SET password_hash = ? WHERE account_id = ?', [hash, req.session.user.id]);
  res.json({ ok: true });
}));

export default router;
