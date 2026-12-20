// Field rules shared by the browser (instant feedback) and the server (the real check).
// The database repeats the important ones as CHECK constraints (see database_DDL.sql).
// Every check returns an error message, or '' when the value is fine.

/** Email providers a customer can sign up with. Keep in step with ck_account_email in the DDL. */
export const EMAIL_PROVIDERS = [
  'gmail.com', 'googlemail.com',
  'yahoo.com', 'yahoo.co.uk', 'ymail.com',
  'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
  'icloud.com', 'me.com',
  'aol.com', 'proton.me', 'protonmail.com',
];

/** Common misspellings, so the message can say what was probably meant. */
const TYPOS = {
  'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gnail.com': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com',
  'hotmal.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.co': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'iclod.com': 'icloud.com',
};

/** Cities the store delivers to (Egypt only: every order ships from Alexandria). */
export const CITIES = [
  'Alexandria', 'Cairo', 'Giza', '6th of October', 'New Cairo', 'Sheikh Zayed',
  'Aswan', 'Asyut', 'Banha', 'Beni Suef', 'Damanhur', 'Damietta', 'El Alamein', 'El Arish',
  'Faiyum', 'Hurghada', 'Ismailia', 'Kafr El Sheikh', 'Luxor', 'Mansoura', 'Marsa Matruh',
  'Minya', 'Port Said', 'Qena', 'Sharm El Sheikh', 'Shebin El Kom', 'Sohag', 'Suez',
  'Tanta', 'Zagazig',
];
export const COUNTRY = 'Egypt';

const squeeze = s => String(s ?? '').trim().replace(/\s+/g, ' ');

/** Email: a normal address, and for customers one from a real provider. */
export function emailError(raw, { customer = true } = {}) {
  const email = squeeze(raw).toLowerCase();
  if (!email) return 'Enter your email address.';
  const m = email.match(/^([a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?)@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/);
  if (!m || m[1].includes('..')) return 'Enter a valid email address, like name@gmail.com.';
  const domain = m[2];
  if (TYPOS[domain]) return `Did you mean ${m[1]}@${TYPOS[domain]}?`;
  if (customer && !EMAIL_PROVIDERS.includes(domain)) return 'Use an email from Gmail, Yahoo, Outlook, Hotmail or iCloud.';
  return '';
}
export const cleanEmail = raw => squeeze(raw).toLowerCase();

/** First or last name: letters (any alphabet, Arabic included), spaces, hyphens and apostrophes. */
export function nameError(raw, label = 'Name') {
  const v = squeeze(raw);
  if (!v) return `${label} is required.`;
  if (/\d/.test(v)) return `${label} can't contain numbers.`;
  if (!/^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u.test(v)) return `${label} can only use letters, spaces, hyphens and apostrophes.`;
  if (v.replace(/[^\p{L}]/gu, '').length < 2) return `${label} needs at least 2 letters.`;
  if (v.length > 50) return `${label} is too long (max 50 characters).`;
  return '';
}
export const cleanName = raw => squeeze(raw);

/** Egyptian mobile: 010, 011, 012 or 015 + 8 digits, with or without +20. Stored as +20 1XX XXX XXXX. */
export function phoneDigits(raw) {
  let d = String(raw ?? '').replace(/[\s().-]/g, '');
  if (!/^\+?\d+$/.test(d)) return null;
  d = d.replace(/^\+/, '').replace(/^0020/, '').replace(/^20(?=1\d{9}$)/, '').replace(/^0(?=1\d{9}$)/, '');
  return /^1[0125]\d{8}$/.test(d) ? d : null;
}
export const phoneError = raw => !squeeze(raw) ? 'Phone is required.'
  : phoneDigits(raw) ? '' : 'Enter an Egyptian mobile number, e.g. 010 1234 5678.';
export const cleanPhone = raw => { const d = phoneDigits(raw); return d && `+20 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`; };

/** Street address: real words, not just symbols. */
export function streetError(raw) {
  const v = squeeze(raw);
  if (!v) return 'Street address is required.';
  if (v.length < 5) return 'Street address is too short. Add the building number and street.';
  if (v.length > 120) return 'Street address is too long (max 120 characters).';
  if ((v.match(/\p{L}/gu) || []).length < 3) return 'Street address needs the street name.';
  if (!/^[\p{L}\p{M}\d ,.'’#/()-]+$/u.test(v)) return 'Street address has characters that do not belong in an address.';
  return '';
}
export const cityError = raw => CITIES.includes(squeeze(raw)) ? '' : 'Choose your city from the list.';

/** Password: 8–72 characters with at least one letter and one number, and not the email itself. */
export function passwordError(pw, email = '') {
  pw = typeof pw === 'string' ? pw : '';
  if (pw.length < 8) return 'Use a password of at least 8 characters.';
  if (pw.length > 72) return 'Password is too long (max 72 characters).';
  if (!/\p{L}/u.test(pw) || !/\d/.test(pw)) return 'Use at least one letter and one number in your password.';
  const local = cleanEmail(email).split('@')[0];
  if (local && (pw.toLowerCase() === cleanEmail(email) || pw.toLowerCase() === local)) return "Your password can't be your email.";
  return '';
}

/** Name on card: as printed, first and last name, letters only. */
export function cardHolderError(raw) {
  const v = squeeze(raw);
  if (!v) return 'Name on card is required.';
  if (/\d/.test(v)) return "Name on card can't contain numbers.";
  if (!/^[\p{L}\p{M}]+(?:[ '’.-]+[\p{L}\p{M}]+)+\.?$/u.test(v)) return 'Write the name as it is printed on the card (first and last name).';
  if (v.length > 80) return 'Name on card is too long (max 80 characters).';
  return '';
}

/** Card expiry MM/YY: not expired and not more than 20 years ahead. */
export function expiryError(raw, now = new Date()) {
  const m = String(raw ?? '').match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m || +m[1] < 1 || +m[1] > 12) return 'Enter the expiry date as MM/YY.';
  const end = new Date(2000 + +m[2], +m[1], 1); // first day after the expiry month
  if (end <= now) return 'This card has expired.';
  if (2000 + +m[2] > now.getFullYear() + 20) return 'That expiry year is too far ahead. Check the card.';
  return '';
}
