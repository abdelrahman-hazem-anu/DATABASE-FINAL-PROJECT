import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Search, ShoppingBag, User, LayoutDashboard, ArrowRight, Trash2, Tag, Lock, Check, ChevronDown, X } from 'lucide-react';
import { api, money, fmtDate, fmtDateTime } from './api.js';
import { useApp, go, Link } from './app.jsx';
import { CITIES, COUNTRY, emailError, nameError, phoneError, streetError, cityError, passwordError, cardHolderError, expiryError } from '../../shared/rules.js';
import { StoreNav, Bottle, shapeOf, Availability, productAvailability, Field, Stepper, Spinner, Empty, ErrorNote, GlassList, Select, LampStage, storm, flood, houseShort } from './ui.jsx';
// three.js loads only on the pages that show 3D (the shop and a product page)
const Showroom = lazy(() => import('./showroom.jsx').then(m => ({ default: m.Showroom })));
const BottleStage3D = lazy(() => import('./showroom.jsx').then(m => ({ default: m.BottleStage3D })));

/* =================================================================== */
/* Shell                                                               */
/* =================================================================== */
export function StoreShell() {
  const { route, me, cart, logout } = useApp();
  const [q, setQ] = useState(route.query.q || '');
  const [compact, setCompact] = useState(() => window.scrollY > 40);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInput = useRef(null);
  const searchToggle = useRef(null);
  useEffect(() => {
    let frame;
    const update = () => {
      frame = null;
      setCompact(window.scrollY > 40);
    };
    const onScroll = () => { if (frame == null) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  useLayoutEffect(() => {
    if (searchOpen && !searchInput.current.form.contains(document.activeElement)) {
      searchInput.current.focus({ preventScroll: true });
    }
  }, [searchOpen]);
  useEffect(() => { setQ(route.query.q || ''); }, [route.query.q]);
  useEffect(() => { setSearchOpen(false); }, [route.path]);
  const p = route.path;
  const productMatch = p.match(/^\/p\/(\d+)$/);

  let page;
  if (p === '/') page = <Shop />;
  else if (productMatch) page = <ProductPage id={productMatch[1]} />;
  else if (p === '/login') page = <Login />;
  else if (p === '/signup') page = <Signup />;
  else if (p === '/cart') page = <NeedCustomer><Cart /></NeedCustomer>;
  else if (p === '/checkout') page = <NeedCustomer><Checkout /></NeedCustomer>;
  else if (p === '/orders') page = <NeedCustomer><Orders /></NeedCustomer>;
  else if (p === '/account') page = <NeedLogin><Account /></NeedLogin>;
  else page = <Empty title="This page does not exist." action={<Link className="btn btn-solid" to="/">Back to the shop</Link>} />;

  return (
    <div className="store">
      <header className={'s-head' + (compact ? ' is-compact' : '') + (searchOpen ? ' search-open' : '')}>
        <div className="s-head-in">
          <Link to="/" className="wordmark" aria-label="Maison home">Maison</Link>
          <button ref={searchToggle} type="button" className="s-search-toggle" aria-label="Search"
            aria-expanded={searchOpen} aria-controls="store-search"
            onMouseDown={e => e.preventDefault()} onClick={e => {
              if (searchOpen) e.currentTarget.focus({ preventScroll: true });
              setSearchOpen(!searchOpen);
            }}>
            <Search size={18} />
          </button>
          <form id="store-search" className="s-search" role="search"
            onFocus={() => setSearchOpen(true)}
            onBlur={e => {
              if (!q && e.relatedTarget !== searchToggle.current && !e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false);
            }}
            onKeyDown={e => {
              if (e.key === 'Escape' && searchToggle.current.offsetWidth) {
                setSearchOpen(false);
                searchToggle.current.focus({ preventScroll: true });
              }
            }}
            onSubmit={e => { e.preventDefault(); go('/', { ...(p === '/' ? route.query : {}), q }); }}>
            <Search size={17} strokeWidth={1.8} />
            <input ref={searchInput} value={q} onChange={e => setQ(e.target.value)} placeholder="Search a fragrance, house or note (try “vanilla”)" aria-label="Search fragrances" />
            {q && <button type="button" className="icon-btn sm" aria-label="Clear search" onClick={() => { setQ(''); go('/', { ...route.query, q: '' }); }}><X size={15} /></button>}
          </form>
          <StoreNav path={p} role={me?.role}>
            <Link to="/" className={p === '/' || productMatch ? 'on' : ''}>Shop</Link>
            {me?.role === 'customer' && <Link to="/orders" className={p === '/orders' ? 'on' : ''}>Orders</Link>}
            {me?.role === 'admin' && <Link to="/admin" className="nav-admin"><LayoutDashboard size={16} /> Dashboard</Link>}
            {me ? <UserMenu me={me} logout={logout} /> : (
              <>
                <AuthLink to="/login" className={p === '/login' ? 'on' : ''}>Log in</AuthLink>
                <AuthLink to="/signup" className={'btn btn-sm btn-outline' + (p === '/signup' ? ' on' : '')}>Sign up</AuthLink>
              </>
            )}
            {me?.role !== 'admin' && (
              <Link to="/cart" className={'bag' + (p === '/cart' ? ' on' : '')} aria-label={`Shopping bag, ${cart.count} items`}>
                <ShoppingBag size={18} strokeWidth={1.8} />
                {cart.count > 0 && <span className="bag-n" key={cart.count}>{cart.count}</span>}
              </Link>
            )}
          </StoreNav>
        </div>
      </header>
      <main className="s-main" key={p}>{page}</main>
      <footer className="s-foot">
        <div><span className="wordmark sm">Maison</span><p>Designer perfume, shipped from Alexandria. Prices in Egyptian pounds, taxes included.</p></div>
        <p className="muted">Alexandria National University · Introduction to Database Systems · Fall 2026</p>
      </footer>
    </div>
  );
}

function UserMenu({ me, logout }) {
  const ref = useRef(null);
  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) ref.current.open = false; };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return (
    <details className="menu" ref={ref}>
      <summary><User size={16} /> {me.first_name} <ChevronDown size={14} /></summary>
      <div className="menu-pop glass glass-menu" onClick={() => { ref.current.open = false; }}>
        <Link to="/account">Account details</Link>
        {me.role === 'customer' && <Link to="/orders">Past orders</Link>}
        <button onClick={logout}>Log out</button>
      </div>
    </details>
  );
}

function AuthLink({ to, ...props }) {
  const { route } = useApp();
  const query = route.path === '/cart' ? { next: '/cart' } : route.query;
  const carry = ['/login', '/signup', '/cart'].includes(route.path) && query.next;
  return <Link to={carry ? to + '?' + new URLSearchParams(query) : to} {...props} />;
}

function NeedLogin({ children }) {
  const { me } = useApp();
  if (!me) return <Empty title="Please log in first." action={<Link className="btn btn-solid" to="/login">Log in</Link>}>You need an account to see this page.</Empty>;
  return children;
}
function NeedCustomer({ children }) {
  const { me } = useApp();
  if (!me) return <Empty title="Please log in to shop." action={<div className="row-gap"><AuthLink className="btn btn-solid" to="/login">Log in</AuthLink><AuthLink className="btn btn-ghost" to="/signup">Create an account</AuthLink></div>}>Your bag and orders are saved to your account.</Empty>;
  if (me.role !== 'customer') return <Empty title="This page is for customers." action={<Link className="btn btn-solid" to="/admin">Go to the dashboard</Link>}>You are logged in as an admin.</Empty>;
  return children;
}

/* =================================================================== */
/* C2 Search and browse                                                */
/* =================================================================== */
const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');
const words = n => n < 20 ? WORDS[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + WORDS[n % 10] : '') : String(n);
const listOf = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const cap = s => s[0].toUpperCase() + s.slice(1);
const SORTS = [['featured', 'Most loved'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['newest', 'Newest'], ['name', 'Name A–Z']];

function Shop() {
  const { route } = useApp();
  const query = route.query;
  const [meta, setMeta] = useState(null);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/catalog/meta').then(setMeta).catch(e => setError(e.message)); }, []);
  const qs = new URLSearchParams(query).toString();
  useEffect(() => {
    setItems(null);
    api('/products?' + qs).then(setItems).catch(e => setError(e.message));
  }, [qs]);

  const set = patch => go('/', { ...query, ...patch });
  const filtered = ['q', 'family', 'house', 'audience', 'concentration', 'note', 'available'].some(k => query[k]);
  const nameOf = (list, idKey, id) => list?.find(x => String(x[idKey]) === String(id))?.name;

  return (
    <div className="shop">
      {!filtered && (
        <section className="intro">
          <div>
            <h1>{meta ? <>{cap(words(meta.families.reduce((t, f) => t + f.products, 0)))} fragrances from {words(meta.houses.filter(h => h.products > 0).length)} houses</> : 'Fragrances from houses'} we know <em>by name</em>.</h1>
            <p>{meta ? listOf(meta.houses.filter(h => h.products > 0).map(h => houseShort(h.name))) : 'Our houses'}, side by side. Walk the shelves below, or search by what you already love: a note, a house, a mood. Every bottle ships from our Alexandria store within two days.</p>
          </div>
          {meta && (
            <ul className="family-row audience-row" aria-label="Browse by who it is made for">
              {meta.audiences.map(a => (
                <li key={a.audience}><button onClick={() => set({ audience: a.audience })}><strong>{a.audience}</strong><span>{a.products} {a.products === 1 ? 'fragrance' : 'fragrances'}</span></button></li>
              ))}
            </ul>
          )}
        </section>
      )}

      {filtered && <h1 className="sr-only">Shop fragrances</h1>}
      {!filtered && items && meta && <h2 className="sr-only">Fragrances by house</h2>}
      {!filtered && items && meta && <Suspense fallback={<section className="showroom" aria-hidden="true" />}><Showroom products={items} houses={meta.houses} /></Suspense>}

      <div className="shop-grid">
        <h2 className="sr-only">Filter fragrances</h2>
        <aside className="filters glass" aria-label="Filters">
          <div className="f-group">
            <h3>Brand</h3>
            <GlassList label="Brand" className="brands" value={query.house || ''} onSelect={k => set({ house: k })}
              items={[{ key: '', label: 'All', count: meta?.houses.reduce((t, h) => t + h.products, 0), hint: 'Every brand we carry.' },
                ...(meta?.houses || []).map(h => ({ key: String(h.supplier_id), label: houseShort(h.name), count: h.products, hint: `${h.name}, ${h.city}, ${h.country}.` }))]} />
          </div>
          <label className="f-group"><h3>Made for</h3>
            <Select value={query.audience || ''} onChange={e => set({ audience: e.target.value })}>
              <option value="">Everyone</option>
              {meta?.audiences.map(a => <option key={a.audience} value={a.audience}>{a.audience} ({a.products})</option>)}
            </Select>
          </label>
          <label className="f-group"><h3>Concentration</h3>
            <Select value={query.concentration || ''} onChange={e => set({ concentration: e.target.value })}>
              <option value="">Any strength</option>
              {meta?.concentrations.map(c => <option key={c}>{c}</option>)}
            </Select>
          </label>
          <label className="f-group"><h3>Contains the note</h3>
            <Select value={query.note || ''} onChange={e => set({ note: e.target.value })}>
              <option value="">Any note</option>
              {meta?.notes.filter(n => n.products > 0).map(n => <option key={n.note_id} value={n.note_id}>{n.name} ({n.products})</option>)}
            </Select>
          </label>
          <label className="check">
            <input type="checkbox" checked={query.available === '1'} onChange={e => set({ available: e.target.checked ? '1' : '' })} />
            <span>Only show what is in stock</span>
          </label>
          {(query.family || query.house || query.audience || query.concentration || query.note || query.available) &&
            <button type="button" className="glass-close" onClick={() => go('/', query.q ? { q: query.q } : {})}>Clear filters</button>}
        </aside>

        <section className="results">
          <div className="results-head">
            <div>
              <h2>{query.q ? <>Results for “{query.q}”</> : query.house ? nameOf(meta?.houses, 'supplier_id', query.house) : query.family ? nameOf(meta?.families, 'family_id', query.family) : 'All fragrances'}</h2>
              <p className="muted">{items ? `${items.length} ${items.length === 1 ? 'fragrance' : 'fragrances'}` : 'Searching…'}
                {query.house && query.q && <> · {nameOf(meta?.houses, 'supplier_id', query.house)}</>}
                {query.family && (query.q || query.house) && <> · {nameOf(meta?.families, 'family_id', query.family)}</>}
                {query.audience && <> · for {query.audience === 'Unisex' ? 'everyone (unisex)' : query.audience.toLowerCase()}</>}
                {query.note && <> · with {nameOf(meta?.notes, 'note_id', query.note)}</>}
                {query.concentration && <> · {query.concentration}</>}
                {filtered && <> · <button className="link" onClick={() => go('/')}>Clear all</button></>}
              </p>
            </div>
            <label className="sort"><span>Sort</span>
              <Select value={query.sort || 'featured'} onChange={e => set({ sort: e.target.value })}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </label>
          </div>
          <ErrorNote>{error}</ErrorNote>
          {!items ? <Spinner label="Finding fragrances" /> : items.length === 0 ? (
            <Empty title="Nothing matches that search." action={<button className="btn btn-ghost" onClick={() => go('/')}>Show every fragrance</button>}>
              Try a single note like “rose” or “oud”, or clear a filter.
            </Empty>
          ) : (
            <ul className="product-grid">
              {items.map((p, i) => <ProductCard key={p.product_id} p={p} i={i} />)}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function ProductCard({ p, i }) {
  return (
    <li className="pcard" style={{ '--tint': p.accent_hex, animationDelay: Math.min(i, 12) * 35 + 'ms' }}>
      <Link to={`/p/${p.product_id}`}>
        <div className="pcard-img"><Bottle hex={p.accent_hex} shape={shapeOf(p)} size={132} label={p.name} photo={p.name} /></div>
        <div className="pcard-body">
          <span className="pcard-house">{p.house}</span>
          <h3>{p.name}</h3>
          <span className="pcard-meta">{p.audience} · {p.family} · {p.concentration}</span>
          <div className="pcard-foot">
            <span className="price">from {money(p.from_price)}</span>
            {productAvailability(p)}
          </div>
        </div>
      </Link>
    </li>
  );
}

/* =================================================================== */
/* Product page                                                        */
/* =================================================================== */
function useAddToBag() {
  const { toast, setCart } = useApp();
  return async (sku, qty) => {
    try {
      const cart = await api('/cart', { method: 'POST', body: { sku_id: sku, quantity: qty } });
      setCart(cart);
      const item = cart.items.find(i => Number(i.sku_id) === Number(sku));
      toast(item ? `${item.name} ${item.size_ml} ml is in your bag.` : 'Added to your bag.');
    } catch (e) { toast(e.message, 'error'); }
  };
}

function ProductPage({ id }) {
  const { me } = useApp();
  const addToBag = useAddToBag();
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  const [sku, setSku] = useState(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setP(null); setErr('');
    api(`/products/${id}`).then(d => {
      setP(d);
      const first = d.sizes.find(s => s.stock_qty > 0) || d.sizes[0];
      setSku(first?.sku_id ?? null); setQty(1);
    }).catch(e => setErr(e.message));
  }, [id]);

  if (err) return <Empty title={err} action={<Link className="btn btn-solid" to="/">Back to the shop</Link>} />;
  if (!p) return <Spinner />;
  const size = p.sizes.find(s => s.sku_id === sku);
  const layers = ['top', 'heart', 'base'].map(l => [l, p.notes.filter(n => n.layer === l)]);

  const add = async () => {
    if (!me) { go('/login', { next: `/p/${p.product_id}`, add: sku, qty, name: p.name }); return; }
    setBusy(true);
    await addToBag(sku, qty);
    setBusy(false);
  };

  return (
    <article className="product" style={{ '--tint': p.accent_hex }}>
      <nav className="crumbs"><Link to="/">Shop</Link> / <Link to={`/?family=${p.family_id}`}>{p.family}</Link> / <span>{p.name}</span></nav>
      <div className="product-top">
        <div className="product-stage"><Suspense fallback={<Bottle hex={p.accent_hex} shape={shapeOf(p)} size={300} label={p.name} photo={p.name} />}><BottleStage3D p={p} /></Suspense></div>
        <div className="product-info">
          <Link to={`/?house=${p.supplier_id}`} className="p-house">{p.house} · {p.house_city}, {p.house_country}</Link>
          <h1>{p.name}</h1>
          <p className="p-meta">{p.audience === 'Unisex' ? 'Unisex' : `For ${p.audience.toLowerCase()}`} · {p.concentration} · {p.family} · {p.launch_year}</p>
          {!p.is_active && <p className="error-note">This fragrance is retired. Admins can still see it.</p>}
          <p className="p-desc">{p.description}</p>

          <fieldset className="sizes">
            <legend>Bottle size</legend>
            {p.sizes.map(s => (
              <label key={s.sku_id} className={'size' + (s.sku_id === sku ? ' on' : '') + (s.stock_qty <= 0 ? ' gone' : '')}>
                <input type="radio" name="size" value={s.sku_id} checked={s.sku_id === sku} onChange={() => { setSku(s.sku_id); setQty(1); }} />
                <strong>{s.size_ml} ml</strong>
                <span>{money(s.price)}</span>
                <Availability stock={s.stock_qty} level={s.reorder_level} pending={s.pending_order_id} compact />
              </label>
            ))}
          </fieldset>

          {size && (
            <div className="buy">
              <Stepper value={qty} max={Math.max(1, Math.min(10, size.stock_qty))} onChange={setQty} disabled={size.stock_qty <= 0} />
              <button className="btn btn-solid btn-lg" disabled={busy || size.stock_qty <= 0 || me?.role === 'admin' || !p.is_active} onClick={add}>
                <ShoppingBag size={17} /> {size.stock_qty <= 0 ? 'Sold out' : `Add to bag · ${money(size.price * qty)}`}
              </button>
            </div>
          )}
          {size?.stock_qty <= 0 && size.pending_order_id && <p className="muted small">We have already ordered more from {p.house}. It usually arrives within a couple of weeks.</p>}
          {me?.role === 'admin' && <p className="muted small">You are logged in as an admin, so buying is switched off.</p>}

          <section className="pyramid" aria-label="Scent pyramid">
            <h2>How it unfolds</h2>
            {layers.map(([l, ns]) => ns.length > 0 && (
              <div key={l} className={'layer l-' + l}>
                <span className="layer-name">{l === 'top' ? 'Top' : l === 'heart' ? 'Heart' : 'Base'}<small>{l === 'top' ? 'first 15 minutes' : l === 'heart' ? 'the next few hours' : 'what lingers'}</small></span>
                <div className="layer-notes">{ns.map(n => <Link key={n.note_id} to={`/?note=${n.note_id}`} className="note-chip">{n.name}</Link>)}</div>
              </div>
            ))}
          </section>
        </div>
      </div>
      {p.related.length > 0 && (
        <section className="related">
          <h2>More {p.family.toLowerCase()} fragrances</h2>
          <ul className="product-grid small">{p.related.map((r, i) => <ProductCard key={r.product_id} p={r} i={i} />)}</ul>
        </section>
      )}
    </article>
  );
}

/* =================================================================== */
/* C3 Cart                                                             */
/* =================================================================== */
function Cart() {
  const { cart, setCart, toast } = useApp();
  const [busy, setBusy] = useState(null);
  const update = async (sku, quantity) => {
    setBusy(sku);
    try { setCart(await api(`/cart/${sku}`, { method: 'PUT', body: { quantity } })); } catch (e) { toast(e.message, 'error'); }
    setBusy(null);
  };
  const remove = async item => {
    setBusy(item.sku_id);
    try { setCart(await api(`/cart/${item.sku_id}`, { method: 'DELETE' })); toast(`Removed ${item.name} from your bag.`); } catch (e) { toast(e.message, 'error'); }
    setBusy(null);
  };
  if (!cart.items.length) return <Empty title="Your bag is empty." action={<Link className="btn btn-solid" to="/">Find a fragrance</Link>}>Bottles you add stay here until you check out.</Empty>;
  const problems = cart.items.filter(i => i.quantity > i.stock_qty || !i.is_active);
  return (
    <div className="cart-page">
      <h1 className="page-title">Your bag</h1>
      <div className="cart-grid">
        <ul className="cart-lines">
          {cart.items.map(i => (
            <li key={i.sku_id} className={busy === i.sku_id ? 'busy' : ''}>
              <Link to={`/p/${i.product_id}`} className="cl-img" style={{ '--tint': i.accent_hex }}><Bottle hex={i.accent_hex} shape={i.product_id % 3} size={70} label={i.name} photo={i.name} /></Link>
              <div className="cl-info">
                <Link to={`/p/${i.product_id}`}><strong>{i.name}</strong></Link>
                <span className="muted">{i.house} · {i.size_ml} ml · {money(i.price)}</span>
                {i.quantity > i.stock_qty && <span className="avail out">{i.stock_qty === 0 ? 'Sold out since you added it' : `Only ${i.stock_qty} left: lower the quantity`}</span>}
                {!i.is_active && <span className="avail out">No longer sold: remove it to check out</span>}
              </div>
              <Stepper value={i.quantity} max={Math.max(i.quantity, Math.min(10, i.stock_qty))} onChange={v => update(i.sku_id, v)} disabled={busy === i.sku_id} />
              <span className="cl-total">{money(i.line_total)}</span>
              <button className="icon-btn" aria-label={`Remove ${i.name}`} onClick={() => remove(i)}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
        <aside className="summary">
          <h2>Summary</h2>
          <dl>
            <div><dt>{cart.count} {cart.count === 1 ? 'bottle' : 'bottles'}</dt><dd>{money(cart.subtotal)}</dd></div>
            <div><dt>Delivery in Egypt</dt><dd>Free</dd></div>
            <div className="sum-total"><dt>Total</dt><dd>{money(cart.subtotal)}</dd></div>
          </dl>
          <p className="muted small">Have a promo code? You can add it at checkout.</p>
          <button className="btn btn-solid btn-lg wide" disabled={problems.length > 0} onClick={() => go('/checkout')}>Check out <ArrowRight size={16} /></button>
          {problems.length > 0 && <p className="error-note">Fix the highlighted {problems.length === 1 ? 'line' : 'lines'} first.</p>}
        </aside>
      </div>
    </div>
  );
}

/* =================================================================== */
/* C4 Checkout                                                         */
/* =================================================================== */
/* Card type from the first digits. It decides how many digits the number has and how
   long the security code is: Mastercard, Visa and Meeza use 16 digits, Amex 15. */
const cardType = d => {
  const n4 = +d.slice(0, 4);
  if (/^3[47]/.test(d)) return { name: 'American Express', len: 15, cvc: 4, groups: [4, 6, 5] };
  if (/^50780[3-8]/.test(d)) return { name: 'Meeza', len: 16, cvc: 3 };
  if (/^5[1-5]/.test(d) || (d.length >= 4 && n4 >= 2221 && n4 <= 2720)) return { name: 'Mastercard', len: 16, cvc: 3 };
  if (/^4/.test(d)) return { name: 'Visa', len: 16, cvc: 3 };
  return { name: '', len: 16, cvc: 3 };
};
const fmtCard = v => {
  const t = cardType(v.replace(/\D/g, ''));
  const d = v.replace(/\D/g, '').slice(0, t.len);
  if (t.groups) { let i = 0; return t.groups.map(g => d.slice(i, i += g)).filter(Boolean).join(' '); }
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
};
const fmtExp = v => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; };

function Checkout() {
  const { me, cart, refreshCart, toast } = useApp();
  const [f, setF] = useState({
    street: me.street || '', city: me.city || '',
    card_holder: `${me.first_name} ${me.last_name}`, card_number: '', expiry: '', cvc: '', promo_code: '',
  });
  const [promo, setPromo] = useState(null);
  const [promoErr, setPromoErr] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const card = cardType(f.card_number.replace(/\D/g, ''));
  const ck = useChecks({
    street: () => streetError(f.street), city: () => cityError(f.city),
    card_holder: () => cardHolderError(f.card_holder), expiry: () => expiryError(f.expiry),
  });

  useEffect(() => { refreshCart(); }, []); // fresh stock numbers
  if (!cart.items.length && !busy) return <Empty title="Your bag is empty." action={<Link className="btn btn-solid" to="/">Find a fragrance</Link>} />;

  const applyPromo = async () => {
    setPromoErr(''); setPromo(null);
    if (!f.promo_code.trim()) return;
    try { setPromo(await api('/promo/check', { method: 'POST', body: { code: f.promo_code } })); }
    catch (e) { setPromoErr(e.message); }
  };
  const discount = promo?.discount || 0;

  const submit = async e => {
    e.preventDefault();
    setErr('');
    const bad = ck.firstError(); if (bad) return setErr(bad);
    setBusy(true);
    try {
      const order = await api('/checkout', { method: 'POST', body: { ...f, promo_code: promo ? promo.code : '' } });
      await refreshCart();
      toast(`Order #${order.order_id} is placed. Thank you!`);
      go('/orders', { placed: order.order_id });
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
      refreshCart();
    }
  };

  return (
    <form className="checkout" onSubmit={submit}>
      <h1 className="page-title">Checkout</h1>
      <div className="cart-grid">
        <div className="co-forms">
          <section className="panel">
            <h2>Deliver to</h2>
            <div className="grid-2">
              <Field label="Street address" className="span-2" error={ck.err('street')}><input value={f.street} onChange={set('street')} onBlur={ck.blur('street')} required maxLength={120} autoComplete="street-address" /></Field>
              <CityField value={f.city} onChange={set('city')} error={ck.err('city')} />
              <CountryField />
            </div>
          </section>
          <section className="panel">
            <h2><Lock size={16} /> Pay by card</h2>
            <div className="grid-2">
              <Field label="Name on card" className="span-2" error={ck.err('card_holder')}><input value={f.card_holder} onChange={set('card_holder')} onBlur={ck.blur('card_holder')} required maxLength={80} autoComplete="cc-name" /></Field>
              <Field label={card.name ? `Card number · ${card.name}` : 'Card number'} className="span-2" hint="Test card: 4242 4242 4242 4242. We keep only the last 4 digits.">
                <input value={f.card_number} onChange={e => setF({ ...f, card_number: fmtCard(e.target.value), cvc: f.cvc.slice(0, cardType(e.target.value.replace(/\D/g, '')).cvc) })} inputMode="numeric" autoComplete="cc-number" placeholder={card.len === 15 ? '1234 567890 12345' : '1234 5678 9012 3456'} maxLength={card.len + 3} required />
              </Field>
              <Field label="Expiry (MM/YY)" error={ck.err('expiry')}><input value={f.expiry} onChange={e => setF({ ...f, expiry: fmtExp(e.target.value) })} onBlur={ck.blur('expiry')} inputMode="numeric" autoComplete="cc-exp" placeholder="08/28" required /></Field>
              <Field label="Security code"><input value={f.cvc} onChange={e => setF({ ...f, cvc: e.target.value.replace(/\D/g, '').slice(0, card.cvc) })} inputMode="numeric" autoComplete="cc-csc" placeholder={card.cvc === 4 ? '1234' : '123'} maxLength={card.cvc} required /></Field>
            </div>
          </section>
        </div>
        <aside className="summary">
          <h2>Your order</h2>
          <ul className="co-lines">
            {cart.items.map(i => <li key={i.sku_id}><span>{i.quantity} × {i.name} <em>{i.size_ml} ml</em></span><span>{money(i.line_total)}</span></li>)}
          </ul>
          <div className="promo-box">
            <Field label="Promo code" error={promoErr}>
              <div className="inline">
                <input value={f.promo_code} onChange={e => { setF({ ...f, promo_code: e.target.value.toUpperCase() }); setPromo(null); setPromoErr(''); }} placeholder="e.g. NILE500" aria-invalid={!!promoErr} />
                <button type="button" className="btn btn-ghost" onClick={applyPromo}><Tag size={15} /> Apply</button>
              </div>
            </Field>
            {promo && <p className="promo-ok"><Check size={15} /> {promo.code}: {promo.description}</p>}
          </div>
          <dl>
            <div><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
            {promo && <div className="disc"><dt>Discount ({promo.code})</dt><dd>−{money(discount)}</dd></div>}
            <div><dt>Delivery</dt><dd>Free</dd></div>
            <div className="sum-total"><dt>Total to pay</dt><dd>{money(cart.subtotal - discount)}</dd></div>
          </dl>
          <ErrorNote>{err}</ErrorNote>
          <button className="btn btn-solid btn-lg wide" disabled={busy}>{busy ? 'Placing your order…' : `Pay ${money(cart.subtotal - discount)}`}</button>
          <p className="muted small">If anything goes wrong, you are not charged and your bag stays as it is.</p>
        </aside>
      </div>
    </form>
  );
}

/* =================================================================== */
/* C5 Past orders                                                      */
/* =================================================================== */
function Orders() {
  const { route } = useApp();
  const placed = Number(route.query.placed) || null;
  const [orders, setOrders] = useState(null);
  const [open, setOpen] = useState(placed);
  useEffect(() => { api('/orders').then(setOrders); }, []);
  if (!orders) return <Spinner label="Loading your orders" />;
  if (!orders.length) return <Empty title="No orders yet." action={<Link className="btn btn-solid" to="/">Start shopping</Link>}>When you check out, your orders appear here.</Empty>;
  const spent = orders.reduce((t, o) => t + Number(o.total), 0);
  return (
    <div className="orders-page">
      {placed && <div className="placed-banner"><Check size={20} /><div><strong>Thank you. Order #{placed} is confirmed.</strong><span>It leaves our store within two days.</span></div></div>}
      <div className="page-head-row">
        <h1 className="page-title">Your orders</h1>
        <p className="muted">{orders.length} orders · {money(spent)} in total</p>
      </div>
      <ul className="order-list">
        {orders.map(o => (
          <li key={o.order_id} className={(open === o.order_id ? 'open' : '') + (placed === o.order_id ? ' fresh' : '')}>
            <button className="ol-head" onClick={() => setOpen(open === o.order_id ? null : o.order_id)} aria-expanded={open === o.order_id}>
              <span className="ol-id">#{o.order_id}</span>
              <span className="ol-date">{fmtDateTime(o.placed_at)}</span>
              <span className="ol-bottles">{o.lines.map(l => <span key={l.sku_id} className="mini-dot" style={{ background: l.accent_hex }} title={l.name} />)} {o.items} {o.items === 1 ? 'bottle' : 'bottles'}</span>
              {o.promo_code ? <span className="tag">{o.promo_code}</span> : <span />}
              <span className="ol-total">{money(o.total)}</span>
              <ChevronDown size={16} className="ol-chev" />
            </button>
            {open === o.order_id && (
              <div className="ol-body">
                <table className="table plain">
                  <tbody>
                    {o.lines.map(l => (
                      <tr key={l.sku_id}>
                        <td><Link to={`/p/${l.product_id}`}><strong>{l.name}</strong></Link> <span className="muted">{l.house} · {l.size_ml} ml</span></td>
                        <td className="num">{l.quantity} × {money(l.unit_price)}</td>
                        <td className="num">{money(l.quantity * l.unit_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="ol-foot">
                  <span className="muted">Sent to {o.ship_street}, {o.ship_city}, {o.ship_country} · Card ending {o.card_last4}</span>
                  <dl>
                    <div><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
                    {o.discount_amount > 0 && <div className="disc"><dt>{o.promo_code}</dt><dd>−{money(o.discount_amount)}</dd></div>}
                    <div className="sum-total"><dt>Paid</dt><dd>{money(o.total)}</dd></div>
                  </dl>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* =================================================================== */
/* C1 Account: log in, sign up, update                                 */
/* =================================================================== */
function useFinishAuth() {
  const { setMe, route, toast } = useApp();
  const addToBag = useAddToBag();
  const { next, add, qty } = route.query;
  return async (me, welcome) => {
    toast(welcome);
    // Finish the write before setMe triggers the cart refresh.
    if (me.role === 'customer' && /^\/p\/\d+$/.test(next) &&
        [add, qty].every(v => /^[1-9]\d*$/.test(v) && Number.isSafeInteger(Number(v)))) {
      await addToBag(Number(add), Number(qty));
    }
    setMe(me);
    history.replaceState(null, '', location.pathname + location.search + '#' + route.path); // drop the pending add from history
    go(me.role === 'admin' ? '/admin' : next || '/');
  };
}

function Login() {
  const finishAuth = useFinishAuth();
  const { route: { query } } = useApp();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    const card = e.currentTarget;
    try {
      const me = await api('/auth/login', { method: 'POST', body: f });
      await flood(card);
      await finishAuth(me, `Welcome back, ${me.first_name}.`);
    } catch (e2) { setErr(e2.message); setBusy(false); storm(card); }
  };
  return (
    <LampStage>
      <form className="auth-card glass" onSubmit={submit} onChange={() => setErr('')}>
        <h1>Welcome back</h1>
        <p className="muted">{query.next?.startsWith('/p/')
          ? `Log in to add ${query.name || 'this'} to your bag.`
          : query.next === '/cart' ? 'Log in to view your bag.' : 'Log in to see your bag and orders.'}</p>
        <Field label="Email"><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required autoComplete="email" /></Field>
        <Field label="Password"><input type="password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required autoComplete="current-password" /></Field>
        <ErrorNote>{err}</ErrorNote>
        <button className="btn btn-solid btn-lg wide" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="muted small center">New here? <AuthLink to="/signup">Create an account</AuthLink></p>
      </form>
    </LampStage>
  );
}

/* Field checks: the same rules the server uses (shared/rules.js). An error shows once the
   field has been left, or after a submit, so nobody is told off while still typing. */
function useChecks(rules) {
  const [seen, setSeen] = useState({});
  const errors = Object.fromEntries(Object.entries(rules).map(([k, r]) => [k, r()]));
  return {
    err: k => (seen[k] || seen.all ? errors[k] : ''),
    blur: k => () => setSeen(s => ({ ...s, [k]: true })),
    firstError: () => { setSeen({ all: true }); return Object.values(errors).find(Boolean) || ''; },
  };
}

const CityField = ({ value, onChange, error, className }) => (
  <Field label="City" error={error} className={className}>
    <Select value={CITIES.includes(value) ? value : ''} onChange={onChange} required aria-label="City">
      <option value="">Choose your city…</option>
      {CITIES.map(c => <option key={c}>{c}</option>)}
    </Select>
  </Field>
);
const CountryField = ({ className }) => (
  <Field label="Country" hint="We deliver inside Egypt only." className={className}><input value={COUNTRY} readOnly aria-readonly="true" tabIndex={-1} /></Field>
);

function ProfileFields({ f, set, withAddress, ck }) {
  return (
    <div className="grid-2">
      <Field label="First name" error={ck.err('first_name')}><input value={f.first_name} onChange={set('first_name')} onBlur={ck.blur('first_name')} required maxLength={50} autoComplete="given-name" /></Field>
      <Field label="Last name" error={ck.err('last_name')}><input value={f.last_name} onChange={set('last_name')} onBlur={ck.blur('last_name')} required maxLength={50} autoComplete="family-name" /></Field>
      <Field label="Email" className="span-2" error={ck.err('email')} hint={withAddress ? 'Gmail, Yahoo, Outlook, Hotmail or iCloud.' : undefined}><input type="email" value={f.email} onChange={set('email')} onBlur={ck.blur('email')} required maxLength={120} autoComplete="email" /></Field>
      {withAddress && <>
        <Field label="Phone" hint="Egyptian mobile, e.g. 010 1234 5678" error={ck.err('phone')}><input type="tel" value={f.phone} onChange={set('phone')} onBlur={ck.blur('phone')} required maxLength={20} inputMode="tel" autoComplete="tel" /></Field>
        <CityField value={f.city} onChange={set('city')} error={ck.err('city')} />
        <Field label="Street address" className="span-2" hint="Building number, street and area" error={ck.err('street')}><input value={f.street} onChange={set('street')} onBlur={ck.blur('street')} required maxLength={120} autoComplete="street-address" /></Field>
        <CountryField className="span-2" />
      </>}
    </div>
  );
}
const profileRules = (f, customer) => ({
  first_name: () => nameError(f.first_name, 'First name'),
  last_name: () => nameError(f.last_name, 'Last name'),
  email: () => emailError(f.email, { customer }),
  ...(customer ? { phone: () => phoneError(f.phone), city: () => cityError(f.city), street: () => streetError(f.street) } : {}),
});

function Signup() {
  const finishAuth = useFinishAuth();
  const [f, setF] = useState({ first_name: '', last_name: '', email: '', phone: '', street: '', city: 'Alexandria', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const ck = useChecks({ ...profileRules(f, true), password: () => passwordError(f.password, f.email) });
  const submit = async e => {
    e.preventDefault(); setErr('');
    const card = e.currentTarget;
    const bad = ck.firstError();
    if (bad) { setErr(bad); storm(card); return; }
    setBusy(true);
    try {
      const me = await api('/auth/signup', { method: 'POST', body: f });
      await flood(card);
      await finishAuth(me, `Welcome to Maison, ${me.first_name}. Try WELCOME10 on your first order.`);
    } catch (e2) { setErr(e2.message); setBusy(false); storm(card); }
  };
  return (
    <LampStage>
      <form className="auth-card glass wide" onSubmit={submit} noValidate>
        <h1>Create your account</h1>
        <p className="muted">Your address is used to fill in checkout. You can change it any time.</p>
        <ProfileFields f={f} set={set} withAddress ck={ck} />
        <Field label="Password" hint="At least 8 characters, with a letter and a number." error={ck.err('password')}><input type="password" value={f.password} onChange={set('password')} onBlur={ck.blur('password')} required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
        <ErrorNote>{err}</ErrorNote>
        <button className="btn btn-solid btn-lg wide" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        <p className="muted small center">Already have one? <AuthLink to="/login">Log in</AuthLink></p>
      </form>
    </LampStage>
  );
}

function Account() {
  const { me, setMe, toast, logout } = useApp();
  const customer = me.role === 'customer';
  const [f, setF] = useState({ first_name: me.first_name, last_name: me.last_name, email: me.email, ...(customer ? { phone: me.phone || '', street: me.street || '', city: me.city || '' } : {}) });
  const [pw, setPw] = useState({ current: '', next: '' });
  const [err, setErr] = useState('');
  const [pwErr, setPwErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const dirty = useMemo(() => Object.keys(f).some(k => (f[k] || '') !== (me[k] || '')), [f, me]);
  const ck = useChecks(profileRules(f, customer));
  const pwCk = useChecks({ next: () => passwordError(pw.next, me.email) });
  const save = async e => {
    e.preventDefault(); setErr('');
    const bad = ck.firstError(); if (bad) return setErr(bad);
    try { setMe(await api('/account', { method: 'PUT', body: f })); toast('Your details are saved.'); } catch (e2) { setErr(e2.message); }
  };
  const savePw = async e => {
    e.preventDefault(); setPwErr('');
    const bad = pwCk.firstError(); if (bad) return setPwErr(bad);
    try { await api('/account/password', { method: 'PUT', body: pw }); setPw({ current: '', next: '' }); toast('Your password is changed.'); } catch (e2) { setPwErr(e2.message); }
  };
  return (
    <div className="account-page">
      <div className="page-head-row">
        <h1 className="page-title">Account</h1>
        <button className="btn btn-ghost" onClick={logout}>Log out</button>
      </div>
      <p className="muted">{me.role === 'admin' ? 'Admin' : 'Customer'} since {fmtDate(me.created_at)}</p>
      <div className="account-grid">
        <form className="panel" onSubmit={save} noValidate>
          <h2>Your details</h2>
          <ProfileFields f={f} set={set} withAddress={customer} ck={ck} />
          <ErrorNote>{err}</ErrorNote>
          <button className="btn btn-solid" disabled={!dirty}>Save changes</button>
        </form>
        <form className="panel" onSubmit={savePw}>
          <h2>Password</h2>
          <Field label="Current password"><input type="password" value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} required autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 8 characters, with a letter and a number." error={pwCk.err('next')}><input type="password" value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} onBlur={pwCk.blur('next')} required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
          <ErrorNote>{pwErr}</ErrorNote>
          <button className="btn btn-ghost">Change password</button>
        </form>
      </div>
    </div>
  );
}
