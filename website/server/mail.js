// Order emails to the admins.
//
// When a customer places an order, every admin gets an email with what was
// bought, by whom, the total and where it ships. Mail goes out through
// Resend (https://resend.com) over HTTPS, so it also works on hosts that
// block ordinary mail servers. Settings, all optional:
//
//   RESEND_API_KEY   the key from resend.com. Without it no mail is sent and
//                    the email is only written to the server log.
//   ORDER_EMAIL_TO   who gets it, comma separated. Default: every admin account.
//   ORDER_EMAIL_FROM the sender. Default: Maison <onboarding@resend.dev>,
//                    which Resend only delivers to the address you signed up with.
//
// Sending never holds up or breaks the checkout: it runs after the reply
// has been sent, and a failure is only logged.
import { query } from './db.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const egp = n => `${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EGP`;

async function recipients() {
  const list = (process.env.ORDER_EMAIL_TO || '').split(',').map(s => s.trim()).filter(Boolean);
  if (list.length) return list;
  return (await query("SELECT email FROM account WHERE role = 'admin' ORDER BY account_id")).map(r => r.email);
}

export async function buildOrderEmail(orderId) {
  const [o] = await query(
    `SELECT t.order_id, t.placed_at, t.items, t.subtotal, t.discount_amount, t.total, pc.code AS promo_code,
            a.first_name, a.last_name, a.email, c.phone,
            o.ship_street, o.ship_city, o.ship_country, o.card_last4
       FROM v_order_total t
       JOIN customer_order o ON o.order_id = t.order_id
       JOIN account a        ON a.account_id = o.customer_id
       JOIN customer c       ON c.customer_id = o.customer_id
       LEFT JOIN promo_code pc ON pc.promo_id = t.promo_id
      WHERE t.order_id = ?`, [orderId]);
  const lines = await query(
    `SELECT p.name, sp.name AS house, s.size_ml, i.quantity, i.unit_price, s.stock_qty
       FROM order_item i
       JOIN sku s       ON s.sku_id = i.sku_id
       JOIN product p   ON p.product_id = s.product_id
       JOIN supplier sp ON sp.supplier_id = p.supplier_id
      WHERE i.order_id = ?
      ORDER BY p.name, s.size_ml`, [orderId]);

  const who = `${o.first_name} ${o.last_name}`;
  const subject = `New order #${o.order_id}: ${egp(o.total)} from ${who}`;
  const rows = lines.map(l => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #e8dfcf"><strong>${esc(l.name)}</strong> ${l.size_ml} ml<br><span style="color:#777;font-size:13px">${esc(l.house)} · ${l.stock_qty} left in stock</span></td>
      <td style="padding:8px 0;border-bottom:1px solid #e8dfcf;text-align:center">${l.quantity}</td>
      <td style="padding:8px 0;border-bottom:1px solid #e8dfcf;text-align:right">${egp(l.quantity * l.unit_price)}</td>
    </tr>`).join('');
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;color:#1e2a44;max-width:560px;margin:auto">
    <h2 style="font-family:Georgia,serif;font-weight:normal;margin:0 0 4px">New order #${o.order_id}</h2>
    <p style="margin:0 0 18px;color:#555">${esc(who)} (${esc(o.email)}${o.phone ? ', ' + esc(o.phone) : ''}) placed an order on ${new Date(o.placed_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' })}.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr style="color:#777;font-size:12px;text-align:left"><th style="padding-bottom:6px">Fragrance</th><th style="text-align:center">Qty</th><th style="text-align:right">Amount</th></tr>
      ${rows}
      <tr><td colspan="2" style="padding-top:10px">Subtotal</td><td style="padding-top:10px;text-align:right">${egp(o.subtotal)}</td></tr>
      ${Number(o.discount_amount) > 0 ? `<tr><td colspan="2">Discount${o.promo_code ? ' (' + esc(o.promo_code) + ')' : ''}</td><td style="text-align:right">−${egp(o.discount_amount)}</td></tr>` : ''}
      <tr><td colspan="2" style="padding-top:6px"><strong>Total</strong></td><td style="padding-top:6px;text-align:right"><strong>${egp(o.total)}</strong></td></tr>
    </table>
    <p style="margin:18px 0 0;font-size:14px"><strong>Ship to</strong><br>${esc(o.ship_street)}, ${esc(o.ship_city)}, ${esc(o.ship_country)}</p>
    <p style="margin:10px 0 0;font-size:14px;color:#555">Paid by card ending ${esc(o.card_last4)}.</p>
  </div>`;
  const text = [
    `New order #${o.order_id} from ${who} (${o.email})`, '',
    ...lines.map(l => `${l.quantity} x ${l.name} ${l.size_ml} ml (${l.house})  ${egp(l.quantity * l.unit_price)}`), '',
    `Subtotal ${egp(o.subtotal)}`,
    ...(Number(o.discount_amount) > 0 ? [`Discount ${o.promo_code || ''} -${egp(o.discount_amount)}`] : []),
    `Total ${egp(o.total)}`, '',
    `Ship to: ${o.ship_street}, ${o.ship_city}, ${o.ship_country}`,
  ].join('\n');
  return { subject, html, text };
}

export async function emailNewOrder(orderId) {
  try {
    const to = await recipients();
    if (!to.length) return;
    const mail = await buildOrderEmail(orderId);
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      console.log(`[order email] RESEND_API_KEY is not set, so nothing was sent. Would send to ${to.join(', ')}: "${mail.subject}"`);
      return;
    }
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.ORDER_EMAIL_FROM || 'Maison <onboarding@resend.dev>', to, ...mail }),
    });
    if (!r.ok) console.error(`[order email] Resend refused order #${orderId}: ${r.status} ${await r.text()}`);
    else console.log(`[order email] Sent order #${orderId} to ${to.join(', ')}`);
  } catch (e) {
    console.error(`[order email] Could not email order #${orderId}: ${e.message}`);
  }
}
