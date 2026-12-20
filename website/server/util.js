// Small helpers shared by the routes.

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** Wrap an async route so thrown errors reach the error handler. */
export const handle = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const requireLogin = (req, res, next) =>
  req.session.user ? next() : next(new HttpError(401, 'Please log in first.'));

export const requireCustomer = (req, res, next) =>
  req.session.user?.role === 'customer' ? next() : next(new HttpError(403, 'Only customers can do this.'));

export const requireAdmin = (req, res, next) =>
  req.session.user?.role === 'admin' ? next() : next(new HttpError(403, 'Admins only.'));

/** Read a trimmed string field; throw a 400 with a readable message if required and empty. */
export function text(body, key, label, { required = true, max = 200 } = {}) {
  const raw = body?.[key];
  if (raw != null && typeof raw === 'object') throw new HttpError(400, `${label} must be text.`);
  const v = raw == null ? '' : String(raw).trim();
  if (required && !v) throw new HttpError(400, `${label} is required.`);
  if (v.length > max) throw new HttpError(400, `${label} is too long (max ${max} characters).`);
  return v || null;
}

export function number(body, key, label, { required = true, min = -Infinity, max = Infinity, integer = false } = {}) {
  const raw = body[key];
  if (raw === '' || raw == null) {
    if (required) throw new HttpError(400, `${label} is required.`);
    return null;
  }
  const n = typeof raw === 'number' || typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(n) || (integer && !Number.isInteger(n))) throw new HttpError(400, `${label} must be ${integer ? 'a whole number' : 'a number'}.`);
  if (n < min || n > max) throw new HttpError(400, `${label} must be between ${min} and ${max}.`);
  return n;
}


/** Card type from the first digits: how many digits its number and security code have. */
export function cardType(d) {
  const n4 = +d.slice(0, 4);
  if (/^3[47]/.test(d)) return { name: 'American Express', len: 15, cvc: 4 };
  if (/^50780[3-8]/.test(d)) return { name: 'Meeza', len: 16, cvc: 3 };
  if (/^5[1-5]/.test(d) || (n4 >= 2221 && n4 <= 2720)) return { name: 'Mastercard', len: 16, cvc: 3 };
  if (/^4/.test(d)) return { name: 'Visa', len: 16, cvc: 3 };
  return { name: 'card', len: 16, cvc: 3 };
}

/** Luhn check for card numbers. */
export function luhnValid(digits) {
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return sum % 10 === 0;
}
