import { useCallback, useEffect, useState } from 'react';
import {
  LayoutGrid, Package, Boxes, Truck, TicketPercent, BarChart3, Store, LogOut, Plus, Search, Pencil,
  Archive, ArchiveRestore, Trash2, Check, X, RotateCcw, ArrowRight, Pause, Play,
} from 'lucide-react';
import { api, money, num, fmtDate, fmtDateTime, toLocalInput } from './api.js';
import { useApp, go, Link } from './app.jsx';
import { Bottle, shapeOf, Odometer, Field, Spinner, Empty, ErrorNote, Sheet, AreaChart, Bars, Select } from './ui.jsx';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutGrid },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/stock', label: 'Stock', icon: Boxes },
  { to: '/admin/supplier-orders', label: 'Supplier orders', icon: Truck },
  { to: '/admin/promos', label: 'Promo codes', icon: TicketPercent },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

/* =================================================================== */
/* Shell                                                               */
/* =================================================================== */
export function AdminShell() {
  const { me, route, logout } = useApp();
  const [badges, setBadges] = useState({});
  const p = route.path;
  const refreshBadges = useCallback(() => {
    if (me?.role === 'admin') api('/admin/overview').then(d => setBadges({ stock: d.kpi.low_stock, orders: d.kpi.pending_supplier_orders })).catch(() => {});
  }, [me]);
  useEffect(refreshBadges, [refreshBadges, p]);

  if (!me || me.role !== 'admin') {
    return <div className="store"><main className="s-main"><Empty title="Admins only." action={<Link className="btn btn-solid" to="/login">Log in as an admin</Link>}>The dashboard is for the people who run the store.</Empty></main></div>;
  }
  const editMatch = p.match(/^\/admin\/products\/(\d+|new)$/);
  let page;
  if (p === '/admin') page = <Overview />;
  else if (p === '/admin/products') page = <ProductsAdmin />;
  else if (editMatch) page = <ProductEditor id={editMatch[1]} />;
  else if (p === '/admin/stock') page = <StockAdmin onChange={refreshBadges} />;
  else if (p === '/admin/supplier-orders') page = <SupplierOrders onChange={refreshBadges} />;
  else if (p === '/admin/promos') page = <Promos />;
  else if (p === '/admin/reports') page = <Reports />;
  else page = <Empty title="This page does not exist." />;

  const active = to => (to === '/admin' ? p === '/admin' : p.startsWith(to));
  return (
    <div className="admin">
      <nav className="dock" aria-label="Admin">
        <Link to="/admin" className="dock-brand" aria-label="Maison dashboard">M</Link>
        <ul>
          {NAV.map(n => {
            const Icon = n.icon;
            const badge = n.to === '/admin/stock' ? badges.stock : n.to === '/admin/supplier-orders' ? badges.orders : 0;
            return (
              <li key={n.to}>
                <Link to={n.to} className={'dock-btn' + (active(n.to) ? ' active' : '')} aria-label={n.label} aria-current={active(n.to) ? 'page' : undefined}>
                  <Icon size={19} strokeWidth={1.75} />
                  {badge > 0 && <span className="dock-badge">{badge}</span>}
                  <span className="dock-tip">{n.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ul className="dock-foot">
          <li><Link to="/" className="dock-btn" aria-label="View the store"><Store size={19} strokeWidth={1.75} /><span className="dock-tip">View the store</span></Link></li>
          <li><button className="dock-btn" onClick={logout} aria-label="Log out"><LogOut size={19} strokeWidth={1.75} /><span className="dock-tip">Log out</span></button></li>
        </ul>
      </nav>
      <main className="a-main" key={p}>{page}</main>
    </div>
  );
}

function Head({ title, sub, children }) {
  return (
    <div className="a-head">
      <div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
      {children && <div className="a-head-act">{children}</div>}
    </div>
  );
}

const StatusTag = ({ s }) => <span className={'status s-' + s.replace(' ', '-')}>{s[0].toUpperCase() + s.slice(1)}</span>;
const MiniBottle = ({ p, size = 40 }) => <span className="mini-b" style={{ '--tint': p.accent_hex }}><Bottle hex={p.accent_hex} shape={shapeOf(p)} size={size} label="" photo={p.name} /></span>;

/* =================================================================== */
/* Overview                                                            */
/* =================================================================== */
function Overview() {
  const { me } = useApp();
  const [d, setD] = useState(null);
  useEffect(() => { api('/admin/overview').then(setD); }, []);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (!d) return <Spinner />;
  const k = d.kpi;
  const change = k.sales_prev_month ? ((k.sales_month / k.sales_prev_month) * 100) : null;
  const daily = d.daily.map(x => ({ ...x, label: new Date(x.day + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }));
  return (
    <div className="overview">
      <Head title={`${greet}, ${me.first_name}`} sub={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <Link to="/admin/products/new" className="btn btn-solid"><Plus size={16} /> New product</Link>
      </Head>

      <section className="ledger" aria-label="Key figures">
        <div><span className="lg-label">Sales today</span><span className="lg-val"><Odometer value={Math.round(k.sales_today)} format={v => num(v)} /></span><span className="lg-note">{k.orders_today} orders · EGP</span></div>
        <div><span className="lg-label">This month so far</span><span className="lg-val"><Odometer value={Math.round(k.sales_month)} format={v => num(v)} /></span><span className="lg-note">{change !== null ? `${change.toFixed(0)}% of last month's ${num(k.sales_prev_month)}` : '—'}</span></div>
        <div><span className="lg-label">Sizes running low</span><span className="lg-val"><Odometer value={k.low_stock} /></span><Link to="/admin/stock" className="lg-note warn link">Review stock <ArrowRight size={13} /></Link></div>
        <div><span className="lg-label">Supplier orders on the way</span><span className="lg-val"><Odometer value={k.pending_supplier_orders} /></span><Link to="/admin/supplier-orders" className="lg-note link">Confirm deliveries <ArrowRight size={13} /></Link></div>
      </section>

      <div className="ov-grid">
        <section className="card span-2">
          <header className="sec-head"><h3>Sales, last 30 days</h3><span className="muted">Hover the line for a day</span></header>
          <AreaChart data={daily} labelKey="label" height={250} />
        </section>
        <section className="card">
          <header className="sec-head"><h3>Needs restocking</h3><Link className="link" to="/admin/stock">Stock <ArrowRight size={13} /></Link></header>
          {d.low.length === 0 ? <p className="muted">Every size is above its reorder level.</p> : (
            <ul className="low-list">
              {d.low.slice(0, 4).map(s => (
                <li key={s.sku_id}>
                  <div><strong>{s.product_name}</strong><span className="muted">{s.size_ml} ml · {s.house}</span></div>
                  <span className={'qty ' + s.stock_status}>{s.stock_qty}<small>/{s.reorder_level}</small></span>
                  <span className="muted small">{s.pending_order_id ? `Order #${s.pending_order_id} placed` : 'Not ordered'}</span>
                </li>
              ))}
              {d.low.length > 4 && <li className="low-more"><Link className="link" to="/admin/stock">{d.low.length - 4} more {d.low.length - 4 === 1 ? 'size needs' : 'sizes need'} attention <ArrowRight size={13} /></Link></li>}
            </ul>
          )}
        </section>
        <section className="card span-3">
          <header className="sec-head"><h3>Latest orders</h3><Link className="link" to="/admin/reports">Reports <ArrowRight size={13} /></Link></header>
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th className="num">Bottles</th><th>Promo</th><th className="num">Total</th></tr></thead>
            <tbody>{d.recent.map(o => (
              <tr key={o.order_id}><td className="mono">#{o.order_id}</td><td>{o.first_name} {o.last_name}</td><td>{fmtDateTime(o.placed_at)}</td><td className="num">{o.items}</td><td>{o.promo_code ? <span className="tag">{o.promo_code}</span> : <span className="muted">—</span>}</td><td className="num strong">{money(o.total)}</td></tr>
            ))}</tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

/* =================================================================== */
/* A1 Products (+ admin search, C2)                                    */
/* =================================================================== */
function ProductsAdmin() {
  const { route, toast } = useApp();
  const [q, setQ] = useState(route.query.q || '');
  const [all, setAll] = useState(true);
  const [rows, setRows] = useState(null);
  const load = useCallback(() => {
    api(`/products?all=${all ? 1 : 0}&sort=name&q=${encodeURIComponent(route.query.q || '')}`).then(setRows);
  }, [all, route.query.q]);
  useEffect(load, [load]);
  const toggle = async p => {
    await api(`/admin/products/${p.product_id}/active`, { method: 'PATCH', body: { is_active: !p.is_active } });
    toast(p.is_active ? `${p.name} is retired. Customers no longer see it.` : `${p.name} is back on sale.`);
    load();
  };
  return (
    <div>
      <Head title="Products" sub="Search the catalogue, add fragrances and change prices or reorder levels.">
        <Link to="/admin/products/new" className="btn btn-solid"><Plus size={16} /> New product</Link>
      </Head>
      <div className="toolbar">
        <form className="a-search" onSubmit={e => { e.preventDefault(); go('/admin/products', { q }); }}>
          <Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, house, family or note" aria-label="Search products" />
        </form>
        <label className="check"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /><span>Include retired products</span></label>
        {route.query.q && <button className="link" onClick={() => { setQ(''); go('/admin/products'); }}>Clear search</button>}
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty title={`Nothing matches “${route.query.q}”.`} /> : (
        <table className="table card-table">
          <thead><tr><th>Fragrance</th><th>Family</th><th>Concentration</th><th>Sizes</th><th className="num">From</th><th className="num">In stock</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map(p => (
              <tr key={p.product_id} className={p.is_active ? '' : 'retired'}>
                <td><div className="with-b"><MiniBottle p={p} /><div><strong>{p.name}</strong><small>{p.house}</small></div></div></td>
                <td>{p.family}</td>
                <td>{p.concentration}</td>
                <td>{p.sizes.map(s => s.size_ml).join(' · ')} ml</td>
                <td className="num">{money(p.from_price)}</td>
                <td className="num">{p.total_stock}{p.sizes.some(s => s.stock_status !== 'ok') && <span className="dot-warn" title="A size is low" />}</td>
                <td><StatusTag s={p.is_active ? 'active' : 'retired'} /></td>
                <td className="row-act">
                  <Link to={`/admin/products/${p.product_id}`} className="btn btn-ghost btn-sm"><Pencil size={13} /> Edit</Link>
                  <button className="btn btn-ghost btn-sm" onClick={() => toggle(p)}>{p.is_active ? <><Archive size={13} /> Retire</> : <><ArchiveRestore size={13} /> Restore</>}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const blankSize = () => ({ size_ml: 50, price: '', stock_qty: 12, reorder_level: 5, reorder_qty: 18 });

function ProductEditor({ id }) {
  const { toast } = useApp();
  const isNew = id === 'new';
  const [meta, setMeta] = useState(null);
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(''); // name the photo is filed under
  useEffect(() => {
    Promise.all([api('/catalog/meta'), api('/admin/suppliers')]).then(([m, s]) => setMeta({ ...m, suppliers: s }));
    if (isNew) {
      setF({ name: '', supplier_id: '', family_id: '', concentration: 'Eau de Parfum', audience: 'Unisex', launch_year: new Date().getFullYear(), description: '', accent_hex: '#B4572B', notes: [{ name: '', layer: 'top' }, { name: '', layer: 'heart' }, { name: '', layer: 'base' }], sizes: [blankSize()] });
    } else {
      api(`/admin/products/${id}`).then(p => { setSaved(p.name); setF({ ...p, accent_hex: p.accent_hex }); });
    }
  }, [id, isNew]);
  if (!f || !meta) return <Spinner />;
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const setNote = (i, patch) => setF({ ...f, notes: f.notes.map((n, j) => (j === i ? { ...n, ...patch } : n)) });
  const setSize = (i, patch) => setF({ ...f, sizes: f.sizes.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const save = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = { ...f, notes: f.notes.filter(n => n.name.trim()) };
      const r = await api(isNew ? '/admin/products' : `/admin/products/${id}`, { method: isNew ? 'POST' : 'PUT', body });
      toast(isNew ? `${f.name} is added to the catalogue.` : `${f.name} is saved.`);
      go(isNew ? `/admin/products/${r.product_id}` : '/admin/products');
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="editor">
      <Head title={isNew ? 'New product' : f.name} sub={isNew ? 'Add a fragrance with its notes and bottle sizes.' : 'Stock changes only through sales and confirmed supplier orders, so it is read-only here.'}>
        <Link to="/admin/products" className="btn btn-ghost">Cancel</Link>
        <button className="btn btn-solid" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add product' : 'Save changes'}</button>
      </Head>
      <ErrorNote>{err}</ErrorNote>
      <div className="editor-grid">
        <section className="card">
          <h3>Fragrance</h3>
          <div className="grid-2">
            <Field label="Name" className="span-2"><input value={f.name} onChange={set('name')} required maxLength={80} /></Field>
            <Field label="House (supplier)"><Select value={f.supplier_id} onChange={set('supplier_id')} required><option value="">Choose…</option>{meta.suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>)}</Select></Field>
            <Field label="Scent family"><Select value={f.family_id} onChange={set('family_id')} required><option value="">Choose…</option>{meta.families.map(s => <option key={s.family_id} value={s.family_id}>{s.name}</option>)}</Select></Field>
            <Field label="Concentration"><Select value={f.concentration} onChange={set('concentration')}>{meta.concentrations.map(c => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Launch year"><input type="number" min="1900" max={new Date().getFullYear() + 1} value={f.launch_year} onChange={set('launch_year')} required /></Field>
            <Field label="Made for" className="span-2"><Select value={f.audience || 'Unisex'} onChange={set('audience')}>{['Men', 'Women', 'Unisex'].map(a => <option key={a}>{a}</option>)}</Select></Field>
            <Field label="Description" className="span-2" hint={`${f.description.length}/600`}><textarea rows="3" value={f.description} onChange={set('description')} required maxLength={600} /></Field>
          </div>
        </section>
        <section className="card bottle-card" style={{ '--tint': f.accent_hex }}>
          <Bottle hex={/^#[0-9a-f]{6}$/i.test(f.accent_hex) ? f.accent_hex : '#1E3157'} shape={isNew ? 0 : shapeOf(f)} size={190} photo={isNew ? null : saved} />
          <Field label="Juice colour"><div className="inline"><input type="color" value={f.accent_hex} onChange={set('accent_hex')} aria-label="Pick colour" /><input value={f.accent_hex} onChange={set('accent_hex')} maxLength={7} /></div></Field>
        </section>
        <section className="card span-2">
          <div className="sec-head"><h3>Notes</h3><button type="button" className="btn btn-ghost btn-sm" onClick={() => setF({ ...f, notes: [...f.notes, { name: '', layer: 'heart' }] })}><Plus size={13} /> Add note</button></div>
          <datalist id="note-list">{meta.notes.map(n => <option key={n.note_id} value={n.name} />)}</datalist>
          <div className="rows">
            {f.notes.map((n, i) => (
              <div key={i} className="row-line">
                <input list="note-list" value={n.name} onChange={e => setNote(i, { name: e.target.value })} placeholder="e.g. Rose (new notes are created)" aria-label={`Note ${i + 1}`} />
                <Select value={n.layer} onChange={e => setNote(i, { layer: e.target.value })} aria-label="Layer"><option value="top">Top</option><option value="heart">Heart</option><option value="base">Base</option></Select>
                <button type="button" className="icon-btn" aria-label="Remove note" onClick={() => setF({ ...f, notes: f.notes.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        </section>
        <section className="card span-2">
          <div className="sec-head"><h3>Bottle sizes, prices and reorder rules</h3><button type="button" className="btn btn-ghost btn-sm" onClick={() => setF({ ...f, sizes: [...f.sizes, blankSize()] })}><Plus size={13} /> Add size</button></div>
          <table className="table plain sizes-table">
            <thead><tr><th>Size (ml)</th><th>Price (EGP)</th><th>Stock</th><th>Reorder below</th><th>Reorder quantity</th><th /></tr></thead>
            <tbody>
              {f.sizes.map((s, i) => (
                <tr key={s.sku_id || 'n' + i}>
                  <td><input type="number" min="2" max="500" value={s.size_ml} onChange={e => setSize(i, { size_ml: e.target.value })} required aria-label="Size in ml" /></td>
                  <td><input type="number" min="1" step="any" value={s.price} onChange={e => setSize(i, { price: e.target.value })} required aria-label="Price" /></td>
                  <td>{s.sku_id ? <span className="ro">{s.stock_qty}</span> : <input type="number" min="0" value={s.stock_qty} onChange={e => setSize(i, { stock_qty: e.target.value })} required aria-label="Opening stock" />}</td>
                  <td><input type="number" min="0" value={s.reorder_level} onChange={e => setSize(i, { reorder_level: e.target.value })} required aria-label="Reorder level" /></td>
                  <td><input type="number" min="1" max="1000" value={s.reorder_qty} onChange={e => setSize(i, { reorder_qty: e.target.value })} required aria-label="Reorder quantity" /></td>
                  <td>{!s.sku_id && f.sizes.length > 1 && <button type="button" className="icon-btn" aria-label="Remove size" onClick={() => setF({ ...f, sizes: f.sizes.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>}
                    {s.sku_id && <span className="muted small">{s.times_sold} sold</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">When a sale takes stock below “Reorder below”, the database places a supplier order for “Reorder quantity” bottles by itself (trigger T3).</p>
        </section>
      </div>
    </form>
  );
}

/* =================================================================== */
/* A2 Stock                                                            */
/* =================================================================== */
function StockAdmin({ onChange }) {
  const { toast, route } = useApp();
  const status = route.query.status || 'attention';
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [ordering, setOrdering] = useState(null);
  const [qty, setQty] = useState(0);
  const load = useCallback(() => { api(`/admin/stock?status=${status}&q=${encodeURIComponent(q)}`).then(setRows); }, [status, q]);
  useEffect(load, [load]);
  const reorder = async s => {
    try {
      await api('/admin/supplier-orders', { method: 'POST', body: { sku_id: s.sku_id, quantity: qty } });
      toast(`Ordered ${qty} × ${s.product_name} ${s.size_ml} ml from ${s.house}.`);
      setOrdering(null); load(); onChange();
    } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div>
      <Head title="Stock" sub="Every bottle size, against the level where we reorder it." />
      <div className="toolbar">
        <div className="segmented" role="tablist">
          {[['attention', 'Needs attention'], ['out', 'Sold out'], ['low', 'Low'], ['ok', 'Healthy'], ['all', 'All sizes']].map(([v, l]) => (
            <button key={v} role="tab" aria-selected={status === v} className={status === v ? 'on' : ''} onClick={() => go('/admin/stock', { status: v })}>{l}</button>
          ))}
        </div>
        <div className="a-search"><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Filter by fragrance or house" aria-label="Filter stock" /></div>
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty title="Nothing here.">{status === 'attention' ? 'Every size is above its reorder level.' : 'No sizes match.'}</Empty> : (
        <table className="table card-table">
          <thead><tr><th>Fragrance</th><th>Size</th><th>Stock vs reorder level</th><th className="num">Sold, 30 days</th><th>Status</th><th>Supplier order</th><th /></tr></thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.sku_id}>
                <td><strong>{s.product_name}</strong><small>{s.house}</small></td>
                <td>{s.size_ml} ml</td>
                <td><div className="meter"><span className="meter-track"><span className={'meter-fill ' + (s.stock_status === 'ok' ? 'good' : s.stock_status)} style={{ width: Math.min(100, (s.stock_qty / Math.max(s.reorder_level * 3, 1)) * 100) + '%' }} /><span className="meter-mark" style={{ left: 33.3 + '%' }} /></span><span className="mono">{s.stock_qty} <span className="muted">/ {s.reorder_level}</span></span></div></td>
                <td className="num">{s.sold_30d}</td>
                <td><StatusTag s={s.stock_status === 'ok' ? 'healthy' : s.stock_status === 'out' ? 'sold out' : 'low'} /></td>
                <td>{s.pending_order_id ? <span className="small">#{s.pending_order_id} · {s.pending_qty} bottles<br /><span className="muted">since {fmtDate(s.pending_since)}</span></span> : <span className="muted">—</span>}</td>
                <td className="row-act">
                  {s.pending_order_id ? <Link className="btn btn-ghost btn-sm" to="/admin/supplier-orders">View order</Link>
                    : ordering === s.sku_id ? (
                      <span className="inline">
                        <input type="number" min="1" value={qty} onChange={e => setQty(e.target.value)} className="qty-in" aria-label="Bottles to order" />
                        <button className="btn btn-solid btn-sm" onClick={() => reorder(s)}>Order</button>
                        <button className="icon-btn" aria-label="Cancel" onClick={() => setOrdering(null)}><X size={14} /></button>
                      </span>
                    ) : <button className="btn btn-ghost btn-sm" onClick={() => { setOrdering(s.sku_id); setQty(s.reorder_qty); }}><RotateCcw size={13} /> Reorder</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* =================================================================== */
/* A3 Supplier orders                                                  */
/* =================================================================== */
/* Place an order by hand: pick a fragrance, one of its sizes and how many
   bottles. A size that already has an order on the way cannot get a second
   one (trigger T4), so those sizes are shown but cannot be picked. */
function NewSupplierOrder({ onDone, onCancel }) {
  const { toast } = useApp();
  const [skus, setSkus] = useState(null);
  const [productId, setProductId] = useState('');
  const [skuId, setSkuId] = useState('');
  const [qty, setQty] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/admin/stock?status=all').then(setSkus).catch(e => setErr(e.message)); }, []);
  if (!skus) return err ? <ErrorNote>{err}</ErrorNote> : <Spinner />;

  const products = [...new Map(skus.map(s => [s.product_id, s])).values()].sort((a, b) => a.house.localeCompare(b.house) || a.product_name.localeCompare(b.product_name));
  const sizes = skus.filter(s => String(s.product_id) === String(productId)).sort((a, b) => a.size_ml - b.size_ml);
  const sku = sizes.find(s => String(s.sku_id) === String(skuId));
  const pickProduct = id => {
    setProductId(id); setErr('');
    const free = skus.filter(s => String(s.product_id) === String(id) && !s.pending_order_id)
      .sort((a, b) => a.stock_qty / Math.max(a.reorder_level, 1) - b.stock_qty / Math.max(b.reorder_level, 1))[0];
    setSkuId(free ? String(free.sku_id) : ''); setQty(free ? String(free.reorder_qty) : '');
  };
  const pickSize = id => { setSkuId(id); const s = sizes.find(x => String(x.sku_id) === String(id)); if (s) setQty(String(s.reorder_qty)); };
  const submit = async e => {
    e.preventDefault(); setErr('');
    if (!sku) return setErr('Choose a bottle size.');
    setBusy(true);
    try {
      const r = await api('/admin/supplier-orders', { method: 'POST', body: { sku_id: sku.sku_id, quantity: Number(qty) } });
      toast(`Order #${r.supplier_order_id}: ${qty} × ${sku.product_name} ${sku.size_ml} ml from ${sku.house}.`);
      onDone();
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };
  const allPending = productId && sizes.length && sizes.every(s => s.pending_order_id);
  return (
    <form className="sheet-form" onSubmit={submit}>
      <Field label="Fragrance">
        <Select value={productId} onChange={e => pickProduct(e.target.value)} required>
          <option value="">Choose a fragrance…</option>
          {products.map(p => <option key={p.product_id} value={p.product_id}>{p.product_name} · {p.house}</option>)}
        </Select>
      </Field>
      {productId && (allPending
        ? <p className="muted">Every size of this fragrance already has an order on the way. Mark it received or cancel it first.</p>
        : <>
          <Field label="Bottle size" hint="Sizes that already have an order on the way are not listed.">
            <Select value={skuId} onChange={e => pickSize(e.target.value)} required>
              {sizes.filter(s => !s.pending_order_id).map(s => <option key={s.sku_id} value={s.sku_id}>{s.size_ml} ml · {s.stock_qty} in stock{s.stock_qty < s.reorder_level ? ' (low)' : ''}</option>)}
            </Select>
          </Field>
          <Field label="Bottles to order" hint={sku ? `Suggested: ${sku.reorder_qty}, this size's usual reorder quantity.` : ''}>
            <input type="number" min="1" max="1000" value={qty} onChange={e => setQty(e.target.value)} required />
          </Field>
          {sku && Number(qty) > 0 && (
            <div className="order-preview">
              <MiniBottle p={{ accent_hex: '#1E3157', product_id: sku.product_id, name: sku.product_name }} size={40} />
              <p><strong>{qty} × {sku.product_name} {sku.size_ml} ml</strong> from {sku.house}.<br />
                <span className="muted">Stock goes from {sku.stock_qty} to {sku.stock_qty + Number(qty)} when you mark it received.</span></p>
            </div>
          )}
        </>)}
      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="sheet-actions"><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button><button className="btn btn-solid" disabled={busy || !sku || allPending}>{busy ? 'Placing…' : 'Place order'}</button></div>
    </form>
  );
}

function SupplierOrders({ onChange }) {
  const { toast, route } = useApp();
  const status = route.query.status || 'pending';
  const [rows, setRows] = useState(null);
  const [placing, setPlacing] = useState(false);
  const load = useCallback(() => { api(`/admin/supplier-orders?status=${status}`).then(setRows); }, [status]);
  useEffect(load, [load]);
  const act = async (o, action) => {
    try {
      const r = await api(`/admin/supplier-orders/${o.supplier_order_id}/${action}`, { method: 'POST' });
      toast(action === 'confirm' ? `Received ${o.quantity} × ${o.product_name} ${o.size_ml} ml. Stock is now ${r.stock_qty}.` : `Order #${o.supplier_order_id} is cancelled.`);
      load(); onChange();
    } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div>
      <Head title="Supplier orders" sub="Order bottles from a house to fill your stock, then confirm the order when the delivery arrives: the bottles are added to stock automatically.">
        <button className="btn btn-solid" onClick={() => setPlacing(true)}><Plus size={16} /> New supplier order</button>
      </Head>
      <Sheet open={placing} title="New supplier order" onClose={() => setPlacing(false)}>
        <NewSupplierOrder onDone={() => { setPlacing(false); if (status !== 'pending') go('/admin/supplier-orders', { status: 'pending' }); else load(); onChange(); }} onCancel={() => setPlacing(false)} />
      </Sheet>
      <div className="toolbar">
        <div className="segmented" role="tablist">
          {[['pending', 'On the way'], ['confirmed', 'Received'], ['cancelled', 'Cancelled'], ['all', 'All']].map(([v, l]) => (
            <button key={v} role="tab" aria-selected={status === v} className={status === v ? 'on' : ''} onClick={() => go('/admin/supplier-orders', { status: v })}>{l}</button>
          ))}
        </div>
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty title={status === 'pending' ? 'No deliveries are waiting.' : 'No orders here.'} /> : (
        <table className="table card-table">
          <thead><tr><th>Order</th><th>Fragrance</th><th>Supplier</th><th className="num">Bottles</th><th>Placed</th><th>{status === 'pending' ? 'Waiting' : 'Closed'}</th><th /></tr></thead>
          <tbody>
            {rows.map(o => (
              <tr key={o.supplier_order_id}>
                <td className="mono">#{o.supplier_order_id}</td>
                <td><div className="with-b"><MiniBottle p={{ accent_hex: o.accent_hex, product_id: 0, name: o.product_name }} size={34} /><div><strong>{o.product_name}</strong><small>{o.size_ml} ml · {o.stock_qty} in stock</small></div></div></td>
                <td>{o.supplier}<small>usually {o.lead_days} days</small></td>
                <td className="num strong">{o.quantity}</td>
                <td>{fmtDate(o.placed_at)}<small>{o.placed_by_name || 'Automatic (stock fell low)'}</small></td>
                <td>{o.status === 'pending'
                  ? <span className={o.age_days > o.lead_days ? 'hot' : ''}>{o.age_days} {o.age_days === 1 ? 'day' : 'days'}{o.age_days > o.lead_days && ' · late'}</span>
                  : <><StatusTag s={o.status} /><small>{fmtDate(o.resolved_at)} · {o.resolved_by_name || '—'}</small></>}</td>
                <td className="row-act">
                  {o.status === 'pending' && <>
                    <button className="btn btn-solid btn-sm" onClick={() => act(o, 'confirm')}><Check size={13} /> Mark received</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => act(o, 'cancel')}>Cancel</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* =================================================================== */
/* A4 Promo codes                                                      */
/* =================================================================== */
const blankPromo = () => {
  const s = new Date(); const e = new Date(Date.now() + 30 * 864e5);
  return { code: '', description: '', discount_type: 'percent', discount_value: 10, min_order_total: 0, max_uses: '', one_per_customer: true, starts_at: toLocalInput(s), ends_at: toLocalInput(e) };
};

function Promos() {
  const { toast } = useApp();
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api('/admin/promos').then(setRows);
  useEffect(() => { load(); }, []);
  const open = p => { setErr(''); setEdit(p ? { ...p, max_uses: p.max_uses ?? '', starts_at: toLocalInput(p.starts_at), ends_at: toLocalInput(p.ends_at), one_per_customer: !!p.one_per_customer } : blankPromo()); };
  const save = async e => {
    e.preventDefault(); setErr('');
    try {
      await api(edit.promo_id ? `/admin/promos/${edit.promo_id}` : '/admin/promos', { method: edit.promo_id ? 'PUT' : 'POST', body: edit });
      toast(`${edit.code.toUpperCase()} is saved.`); setEdit(null); load();
    } catch (e2) { setErr(e2.message); }
  };
  const toggle = async p => {
    await api(`/admin/promos/${p.promo_id}/active`, { method: 'PATCH', body: { is_active: !p.is_active } });
    toast(p.is_active ? `${p.code} is paused.` : `${p.code} is switched back on.`); load();
  };
  const set = k => e => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <div>
      <Head title="Promo codes" sub="Discounts customers type at checkout. Usage is counted from real orders.">
        <button className="btn btn-solid" onClick={() => open(null)}><Plus size={16} /> New promo code</button>
      </Head>
      {!rows ? <Spinner /> : (
        <table className="table card-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Valid</th><th>Used</th><th className="num">Discount given</th><th>State</th><th /></tr></thead>
          <tbody>
            {rows.map(p => (
              <tr key={p.promo_id}>
                <td><span className="code">{p.code}</span><small>{p.description}</small></td>
                <td><strong>{p.discount_type === 'percent' ? `${Number(p.discount_value)}% off` : `${money(p.discount_value)} off`}</strong><small>{p.min_order_total > 0 ? `orders over ${money(p.min_order_total)}` : 'any order'}{p.one_per_customer ? ' · once each' : ''}</small></td>
                <td>{fmtDate(p.starts_at)} → {fmtDate(p.ends_at)}</td>
                <td><div className="meter"><span className="meter-track"><span className="meter-fill ok" style={{ width: p.max_uses ? Math.min(100, (p.times_used / p.max_uses) * 100) + '%' : '0%' }} /></span><span className="mono">{p.times_used}{p.max_uses ? ` / ${p.max_uses}` : ''}</span></div></td>
                <td className="num">{money(p.discount_given)}</td>
                <td><StatusTag s={p.state} /></td>
                <td className="row-act">
                  <button className="btn btn-ghost btn-sm" onClick={() => open(p)}><Pencil size={13} /> Edit</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => toggle(p)}>{p.is_active ? <><Pause size={13} /> Pause</> : <><Play size={13} /> Resume</>}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Sheet open={!!edit} title={edit?.promo_id ? `Edit ${edit.code}` : 'New promo code'} onClose={() => setEdit(null)}>
        {edit && (
          <form className="sheet-form" onSubmit={save}>
            <Field label="Code" hint="Capital letters and digits, 3–20 characters."><input value={edit.code} onChange={e => setEdit({ ...edit, code: e.target.value.toUpperCase().replace(/\s/g, '') })} required maxLength={20} className="code-in" /></Field>
            <Field label="Description"><input value={edit.description} onChange={set('description')} required maxLength={160} /></Field>
            <div className="grid-2">
              <Field label="Type"><Select value={edit.discount_type} onChange={set('discount_type')}><option value="percent">Percent off</option><option value="fixed">Fixed amount off</option></Select></Field>
              <Field label={edit.discount_type === 'percent' ? 'Percent (1–90)' : 'Amount (EGP)'}><input type="number" min="1" max={edit.discount_type === 'percent' ? 90 : undefined} step={edit.discount_type === 'percent' ? 1 : 'any'} value={edit.discount_value} onChange={set('discount_value')} required /></Field>
              <Field label="Minimum order (EGP)"><input type="number" min="0" value={edit.min_order_total} onChange={set('min_order_total')} /></Field>
              <Field label="Usage limit" hint="Empty = unlimited"><input type="number" min="1" value={edit.max_uses} onChange={set('max_uses')} /></Field>
              <Field label="Starts"><input type="datetime-local" value={edit.starts_at} onChange={set('starts_at')} required /></Field>
              <Field label="Ends"><input type="datetime-local" value={edit.ends_at} onChange={set('ends_at')} required /></Field>
            </div>
            <label className="check"><input type="checkbox" checked={edit.one_per_customer} onChange={set('one_per_customer')} /><span>Each customer can use it once</span></label>
            <ErrorNote>{err}</ErrorNote>
            <div className="sheet-actions"><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-solid">Save code</button></div>
          </form>
        )}
      </Sheet>
    </div>
  );
}

/* =================================================================== */
/* A5 Reports                                                          */
/* =================================================================== */
function Reports() {
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  const [day, setDay] = useState(today.toISOString().slice(0, 10));
  const [months, setMonths] = useState(3);
  const [d, setD] = useState(null);
  useEffect(() => { api(`/admin/reports?day=${day}&months=${months}`).then(setD); }, [day, months]);
  if (!d) return <Spinner label="Running reports" />;
  const SalesCard = ({ title, r, children }) => (
    <section className="card report-sales">
      <header className="sec-head"><h3>{title}</h3>{children}</header>
      <p className="rs-label">{r.label}</p>
      <p className="rs-total">{money(r.total)}</p>
      <dl className="rs-facts">
        <div><dt>Orders</dt><dd>{r.orders}</dd></div>
        <div><dt>Bottles</dt><dd>{r.bottles}</dd></div>
        <div><dt>Before discounts</dt><dd>{money(r.gross)}</dd></div>
        <div><dt>Promo discounts</dt><dd>{r.discounts > 0 ? '−' : ''}{money(r.discounts)}</dd></div>
      </dl>
    </section>
  );
  return (
    <div className="reports">
      <Head title="Reports" sub="Sales, customers, best sellers, deliveries and promo codes, straight from the database.">
        <label className="sort"><span>Period for rankings</span>
          <Select value={months} onChange={e => setMonths(Number(e.target.value))}>
            <option value={1}>Last month</option><option value={3}>Last 3 months</option><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option>
          </Select>
        </label>
      </Head>
      <div className="rep-grid">
        <SalesCard title="Sales, previous month" r={d.prevMonth} />
        <SalesCard title="Sales on a day" r={d.dayRow}><input type="date" value={day} onChange={e => setDay(e.target.value)} aria-label="Pick a day" /></SalesCard>
        <section className="card">
          <header className="sec-head"><h3>Sales by month</h3></header>
          <Bars data={d.byMonth} valueKey="total" labelKey="label" format={v => num(Math.round(v))} />
        </section>

        <section className="card span-2">
          <header className="sec-head"><h3>Top 5 customers</h3><span className="muted">by amount paid, {months === 1 ? 'last month' : `last ${months} months`}</span></header>
          <table className="table plain">
            <thead><tr><th>#</th><th>Customer</th><th>City</th><th className="num">Orders</th><th>Last order</th><th className="num">Paid</th></tr></thead>
            <tbody>{d.topCustomers.map((c, i) => (
              <tr key={c.account_id}><td className="rank">{i + 1}</td><td><strong>{c.first_name} {c.last_name}</strong><small>{c.email}</small></td><td>{c.city}</td><td className="num">{c.orders}</td><td>{fmtDate(c.last_order)}</td><td className="num strong">{money(c.spent)}</td></tr>
            ))}</tbody>
          </table>
        </section>
        <section className="card">
          <header className="sec-head"><h3>Most reordered</h3><span className="muted">received deliveries</span></header>
          <table className="table plain compact">
            <tbody>{d.reorders.map((r, i) => <tr key={i}><td>{r.product_name} <span className="muted">{r.size_ml} ml</span></td><td className="num">{r.times_reordered}×</td><td className="num muted">{r.bottles} btl</td></tr>)}</tbody>
          </table>
        </section>

        <section className="card span-3">
          <header className="sec-head"><h3>Top 10 best sellers</h3><span className="muted">bottles sold, {months === 1 ? 'last month' : `last ${months} months`}</span></header>
          <table className="table plain">
            <thead><tr><th>#</th><th>Fragrance</th><th>Family</th><th>Bottles sold</th><th className="num">Buyers</th><th className="num">Revenue</th></tr></thead>
            <tbody>{d.bestSellers.map((b, i) => {
              const max = d.bestSellers[0].bottles;
              return (
                <tr key={b.product_id}><td className="rank">{i + 1}</td><td><div className="with-b"><MiniBottle p={b} size={34} /><div><strong>{b.name}</strong><small>{b.house}</small></div></div></td><td>{b.family}</td>
                  <td><div className="meter"><span className="meter-track wide"><span className="meter-fill ok" style={{ width: (b.bottles / max) * 100 + '%', background: b.accent_hex }} /></span><span className="mono">{b.bottles}</span></div></td>
                  <td className="num">{b.buyers}</td><td className="num strong">{money(b.revenue)}</td></tr>
              );
            })}</tbody>
          </table>
        </section>

        <section className="card span-3">
          <header className="sec-head"><h3>Pending supplier orders</h3><Link className="link" to="/admin/supplier-orders">Manage <ArrowRight size={13} /></Link></header>
          {d.pending.length === 0 ? <p className="muted">No deliveries are waiting.</p> : (
            <table className="table plain">
              <thead><tr><th>Order</th><th>Fragrance</th><th>Supplier</th><th className="num">Bottles</th><th className="num">In stock now</th><th>Placed</th><th>Waiting</th></tr></thead>
              <tbody>{d.pending.map(o => (
                <tr key={o.supplier_order_id}><td className="mono">#{o.supplier_order_id}</td><td><strong>{o.product_name}</strong> <span className="muted">{o.size_ml} ml</span></td><td>{o.supplier}</td><td className="num">{o.quantity}</td><td className="num">{o.stock_qty}</td><td>{fmtDate(o.placed_at)}<small>{o.placed_by_name}</small></td><td className={o.age_days > o.lead_days ? 'hot' : ''}>{o.age_days} d{o.age_days > o.lead_days ? ' · late' : ''}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>

        <section className="card span-3">
          <header className="sec-head"><h3>Promo code usage</h3><Link className="link" to="/admin/promos">Manage <ArrowRight size={13} /></Link></header>
          <table className="table plain">
            <thead><tr><th>Code</th><th>Discount</th><th className="num">Times used</th><th className="num">Customers</th><th className="num">Discount given</th><th className="num">Revenue with code</th></tr></thead>
            <tbody>{d.promoUsage.map(p => (
              <tr key={p.promo_id}><td><span className="code">{p.code}</span><small>{p.description}</small></td><td>{p.discount_type === 'percent' ? `${Number(p.discount_value)}%` : money(p.discount_value)}</td><td className="num">{p.times_used}{p.max_uses ? <span className="muted"> / {p.max_uses}</span> : ''}</td><td className="num">{p.customers}</td><td className="num">{money(p.discount_given)}</td><td className="num strong">{money(p.revenue)}</td></tr>
            ))}</tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
