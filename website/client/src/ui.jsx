import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Minus, Plus, Loader2, ChevronDown, Check } from 'lucide-react';
import { money } from './api.js';

export function StoreNav({ path, role, children }) {
  const nav = useRef(null);
  const indicator = useRef(null);

  useLayoutEffect(() => {
    const root = nav.current;
    const line = indicator.current;
    const links = [...root.querySelectorAll(':scope > a')];
    const active = root.querySelector(':scope > a.on');
    let hovered = null;
    let focused = links.find(link => link.matches(':focus-visible'));
    const move = (target = focused || hovered || active) => {
      if (target) {
        const { left, width } = target.getBoundingClientRect();
        const x = left - root.getBoundingClientRect().left;
        line.style.transform = `translateX(${x}px) scaleX(${width})`;
      }
      line.style.opacity = target ? '1' : '0';
    };
    const enter = e => { hovered = e.currentTarget; move(hovered); };
    const leave = () => { hovered = null; move(); };
    const focus = e => {
      if (e.currentTarget.matches(':focus-visible')) {
        focused = e.currentTarget;
        move(focused);
      }
    };
    const blur = () => { focused = null; move(); };
    const observer = new ResizeObserver(() => move());
    observer.observe(root);
    for (const link of links) {
      observer.observe(link);
      link.addEventListener('mouseenter', enter);
      link.addEventListener('mouseleave', leave);
      link.addEventListener('focus', focus);
      link.addEventListener('blur', blur);
    }
    move();
    return () => {
      observer.disconnect();
      for (const link of links) {
        link.removeEventListener('mouseenter', enter);
        link.removeEventListener('mouseleave', leave);
        link.removeEventListener('focus', focus);
        link.removeEventListener('blur', blur);
      }
    };
  }, [path, role]);

  return (
    <nav ref={nav} className="s-nav" aria-label="Main">
      {children}
      <span ref={indicator} className="s-nav-indicator" aria-hidden="true" />
    </nav>
  );
}

/* ---------- Bottle: the product photo, or a drawing from the juice colour ----------
   photo = the product name. Its picture is /bottles/<name-as-slug>.png; a product
   without one (e.g. a new product an admin just added) falls back to the drawing. */
export const photoSlug = name => String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const noPhoto = new Set();
const SHAPES = [
  // tall rectangle
  { glass: 'M22 34 h36 a6 6 0 0 1 6 6 v62 a8 8 0 0 1 -8 8 h-32 a8 8 0 0 1 -8 -8 v-62 a6 6 0 0 1 6 -6z', juiceTop: 52, neck: [33, 24, 14, 10], cap: [29, 8, 22, 17, 3] },
  // squat square
  { glass: 'M14 46 h52 a8 8 0 0 1 8 8 v48 a8 8 0 0 1 -8 8 h-52 a8 8 0 0 1 -8 -8 v-48 a8 8 0 0 1 8 -8z', juiceTop: 62, neck: [33, 36, 14, 10], cap: [26, 16, 28, 21, 4] },
  // rounded flask
  { glass: 'M30 40 h20 c14 6 22 18 22 34 c0 22 -14 36 -32 36 s-32 -14 -32 -36 c0 -16 8 -28 22 -34z', juiceTop: 66, neck: [33, 30, 14, 10], cap: [31, 10, 18, 21, 9] },
];
export function Bottle({ hex = '#1E3157', shape = 0, size = 120, label, photo }) {
  const s = SHAPES[shape % SHAPES.length];
  const id = useId().replace(/:/g, '');
  const slug = photoSlug(photo);
  const [, setMissing] = useState(0);
  if (slug && !noPhoto.has(slug)) {
    return <img className="bottle bottle-photo" src={`/bottles/${slug}.png`} width={Math.round(size * 0.75)} height={size} alt={label ?? photo} loading="lazy" decoding="async" draggable="false"
      onError={() => { noPhoto.add(slug); setMissing(n => n + 1); }} />;
  }
  const [nx, ny, nw, nh] = s.neck;
  const [cx, cy, cw, ch, cr] = s.cap;
  return (
    <svg className="bottle" viewBox="0 0 80 116" width={size * 0.69} height={size} role="img" aria-label={label || 'Perfume bottle'}>
      <defs>
        <clipPath id={`g${id}`}><path d={s.glass} /></clipPath>
        <linearGradient id={`j${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={hex} stopOpacity=".95" />
          <stop offset=".55" stopColor={hex} stopOpacity=".78" />
          <stop offset="1" stopColor={hex} stopOpacity=".95" />
        </linearGradient>
      </defs>
      <rect x={cx} y={cy} width={cw} height={ch} rx={cr} className="b-cap" />
      <rect x={nx} y={ny} width={nw} height={nh} rx="2" className="b-neck" />
      <path d={s.glass} className="b-glass" />
      <g clipPath={`url(#g${id})`}>
        <rect x="0" y={s.juiceTop} width="80" height="80" fill={`url(#j${id})`} />
        <path d={`M0 ${s.juiceTop} q20 -3 40 0 t40 0`} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" />
        <rect x="18" y="30" width="5" height="76" rx="2.5" fill="#fff" opacity=".35" />
      </g>
      <path d={s.glass} className="b-edge" />
    </svg>
  );
}
export const shapeOf = p => (p?.product_id ?? 0) % 3;
/** "Dior Parfums" -> "Dior": the house name without the trade suffix. */
export const houseShort = name => String(name || '').replace(/ (Perfumes|Beauty|Beauté|Fragrances|Parfums)$/, '');

/* ---------- Availability (C2: "see whether they are available") ---------- */
export function Availability({ stock, level = 5, pending, compact }) {
  if (stock <= 0) return <span className="avail out">{compact ? 'Sold out' : pending ? 'Sold out · restock ordered' : 'Sold out'}</span>;
  if (stock < level || stock <= 3) return <span className="avail low">Only {stock} left</span>;
  return <span className="avail ok">In stock</span>;
}
export function productAvailability(p) {
  const total = Number(p.total_stock ?? p.sizes?.reduce((t, s) => t + s.stock_qty, 0) ?? 0);
  if (total <= 0) return <span className="avail out">Sold out</span>;
  const anyLow = p.sizes?.some(s => s.stock_qty > 0 && s.stock_qty < s.reorder_level);
  const anyOut = p.sizes?.some(s => s.stock_qty <= 0);
  if (anyOut) return <span className="avail low">Some sizes sold out</span>;
  if (anyLow) return <span className="avail low">Low on some sizes</span>;
  return <span className="avail ok">In stock</span>;
}

/* ---------- Odometer numbers ---------- */
export function Odometer({ value, format = v => String(v) }) {
  const t = format(value);
  return (
    <span className="odo" aria-label={t}>
      {t.split('').map((ch, i) => /\d/.test(ch)
        ? <Digit key={t.length - i} d={+ch} delay={i * 40} />
        : <span key={'s' + (t.length - i)} aria-hidden>{ch}</span>)}
    </span>
  );
}
function Digit({ d, delay }) {
  const [v, setV] = useState(0);
  useEffect(() => { const x = setTimeout(() => setV(d), 40); return () => clearTimeout(x); }, [d]);
  return (
    <span className="odo-d" aria-hidden>
      <span style={{ transform: `translateY(${-v * 10}%)`, transitionDelay: `${delay}ms` }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => <span key={n}>{n}</span>)}
      </span>
    </span>
  );
}

/* ---------- Form bits ---------- */
export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={'field ' + className}>
      <span className="f-label">{label}</span>
      {children}
      {hint && !error && <span className="f-hint">{hint}</span>}
      {error && <span className="f-error">{error}</span>}
    </label>
  );
}

export function Stepper({ value, min = 1, max = 10, onChange, disabled }) {
  return (
    <span className="stepper">
      <button type="button" aria-label="One less" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}><Minus size={14} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="One more" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><Plus size={14} /></button>
    </span>
  );
}

export const Spinner = ({ label = 'Loading' }) => (
  <div className="spinner" role="status"><Loader2 size={20} className="spin" /> {label}…</div>
);

export const Empty = ({ title, children, action }) => (
  <div className="empty-state">
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action}
  </div>
);

export const ErrorNote = ({ children }) => children ? <p className="error-note" role="alert">{children}</p> : null;

/* ---------- Side sheet ---------- */
export function Sheet({ open, title, onClose, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const k = e => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <div className={'sheet-wrap' + (open ? ' open' : '')} aria-hidden={!open}>
      <div className="sheet-scrim" onClick={onClose} />
      <aside className={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="sheet-body">{open && children}</div>
      </aside>
    </div>
  );
}

/* ---------- Toasts ---------- */
export function Toasts({ items, dismiss }) {
  return (
    <div className="toasts" aria-live="polite">
      {items.map(t => (
        <div key={t.id} className={'toast' + (t.kind === 'error' ? ' err' : '')}>
          <span>{t.message}</span>
          <button className="toast-x" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}

/* ---------- Charts ---------- */
export function AreaChart({ data, valueKey = 'total', labelKey = 'label', height = 200, format = money }) {
  const [hover, setHover] = useState(null);
  if (!data.length) return null;
  const W = 640, H = height, P = { l: 8, r: 8, t: 14, b: 24 };
  const max = Math.max(...data.map(d => Number(d[valueKey])), 1) * 1.15;
  const x = i => P.l + (i * (W - P.l - P.r)) / Math.max(data.length - 1, 1);
  const y = v => P.t + (1 - Number(v) / max) * (H - P.t - P.b);
  const pts = data.map((d, i) => [x(i), y(d[valueKey])]);
  const line = pts.map((p, i) => (i ? `L${p[0]},${p[1]}` : `M${p[0]},${p[1]}`)).join(' ');
  const h = hover ?? data.length - 1;
  const onMove = e => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1)))));
  };
  const every = Math.ceil(data.length / 8);
  return (
    <div className="chart">
      <div className="chart-read"><span>{data[h][labelKey]}</span><strong>{format(data[h][valueKey])}</strong>{data[h].orders != null && <em>{data[h].orders} orders</em>}</div>
      <svg viewBox={`0 0 ${W} ${H}`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="Sales chart">
        <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--wine)" stopOpacity=".2" /><stop offset="1" stopColor="var(--wine)" stopOpacity="0" /></linearGradient></defs>
        {[0.25, 0.5, 0.75].map(f => <line key={f} x1={P.l} x2={W - P.r} y1={P.t + f * (H - P.t - P.b)} y2={P.t + f * (H - P.t - P.b)} className="grid" />)}
        <path d={`${line} L${x(data.length - 1)},${H - P.b} L${P.l},${H - P.b} Z`} fill="url(#area)" />
        <path d={line} className="line draw" pathLength="1" />
        {data.map((d, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className={'axis' + (i === h ? ' on' : '')}>{d[labelKey]}</text>)}
        <line x1={x(h)} x2={x(h)} y1={P.t} y2={H - P.b} className="cross" />
        <circle cx={x(h)} cy={y(data[h][valueKey])} r="4.5" className="dot" />
      </svg>
    </div>
  );
}

export function Bars({ data, valueKey, labelKey, format = v => v, hexKey }) {
  const max = Math.max(...data.map(d => Number(d[valueKey])), 1);
  return (
    <ul className="hbars">
      {data.map((d, i) => (
        <li key={i}>
          <span className="hb-label">{d[labelKey]}</span>
          <span className="hb-track"><span className="hb-fill" style={{ '--w': Number(d[valueKey]) / max, background: hexKey ? d[hexKey] : undefined, animationDelay: i * 50 + 'ms' }} /></span>
          <span className="hb-val">{format(d[valueKey])}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- GlassList: a menu where the item under the pointer lights up
   with a dash and a dot, the others fade, and a caption names it ---------- */
export function GlassList({ items, value, onSelect, label, className = '' }) {
  const [hot, setHot] = useState(null);
  const shown = hot ?? value ?? items[0]?.key;
  const i = Math.max(0, items.findIndex(it => String(it.key) === String(shown)));
  return (
    <div className="glass-list-wrap">
      <ul className={'glass-list ' + className + (hot != null ? ' hovering' : '')} aria-label={label} onMouseLeave={() => setHot(null)}>
        {items.map(it => {
          const on = String(it.key) === String(value ?? '');
          return (
            <li key={it.key}>
              <button type="button" className={(on ? 'on ' : '') + (String(it.key) === String(hot) ? 'hot' : '')} aria-pressed={on}
                onMouseEnter={() => setHot(it.key)} onFocus={() => setHot(it.key)} onBlur={() => setHot(null)}
                onClick={() => onSelect(it.key)}>
                {it.label}{it.count != null && <small>{it.count}</small>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="glass-caption" aria-live="polite">
        <span className="mono">{String(i + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
        <span key={shown} className="glass-hint">{items[i]?.hint}</span>
      </p>
    </div>
  );
}

/* ---------- Select: a styled stand-in for <select>. Takes the same
   <option> children and calls onChange({ target: { value } }), so it drops in
   where a native select was. A hidden native select keeps `required` working. ---------- */
const textOf = n => n == null || typeof n === 'boolean' ? '' : Array.isArray(n) ? n.map(textOf).join('') : isValidElement(n) ? textOf(n.props.children) : String(n);
function readOptions(children, out = []) {
  Children.forEach(children, c => {
    if (!isValidElement(c)) return;
    if (c.type === 'option') out.push({ value: String(c.props.value ?? textOf(c.props.children)), label: c.props.children, text: textOf(c.props.children), disabled: !!c.props.disabled });
    else if (c.props?.children) readOptions(c.props.children, out);
  });
  return out;
}
export function Select({ value, onChange, children, required, disabled, className = '', id, name, 'aria-label': ariaLabel }) {
  const opts = readOptions(children);
  const val = String(value ?? '');
  const sel = opts.findIndex(o => o.value === val);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState(null);
  const btn = useRef(null), list = useRef(null), typed = useRef({ s: '', t: 0 });
  const uid = useId();

  const place = () => {
    const r = btn.current.getBoundingClientRect();
    const below = innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < 220 && above > below;
    setPos({ left: r.left, width: r.width, up, top: up ? undefined : r.bottom + 6, bottom: up ? innerHeight - r.top + 6 : undefined, maxH: Math.min(320, up ? above : below) });
  };
  const show = () => { if (disabled) return; place(); setActive(sel >= 0 ? sel : 0); setOpen(true); };
  const hide = (refocus = true) => { setOpen(false); if (refocus) btn.current?.focus(); };
  const pick = i => { const o = opts[i]; if (!o || o.disabled) return; if (o.value !== val) onChange?.({ target: { value: o.value, name } }); hide(); };

  useEffect(() => {
    if (!open) return;
    const away = e => { if (!btn.current?.contains(e.target) && !list.current?.contains(e.target)) hide(false); };
    const move = e => { if (!list.current?.contains(e.target)) place(); };
    document.addEventListener('pointerdown', away);
    addEventListener('scroll', move, true); addEventListener('resize', move);
    return () => { document.removeEventListener('pointerdown', away); removeEventListener('scroll', move, true); removeEventListener('resize', move); };
  }, [open]);
  // keep the list on screen horizontally, and the active row in view
  useLayoutEffect(() => {
    const el = list.current; if (!open || !el) return;
    const over = el.getBoundingClientRect().right - (innerWidth - 12);
    if (over > 0) el.style.left = Math.max(12, pos.left - over) + 'px';
  }, [open, pos]);
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  const step = (from, d) => { for (let i = from + d; i >= 0 && i < opts.length; i += d) if (!opts[i].disabled) return i; return from; };
  const onKey = e => {
    const k = e.key;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); show(); }
      return;
    }
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); }
    else if (k === 'Tab') hide(false);
    else if (k === 'ArrowDown') { e.preventDefault(); setActive(a => step(a, 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); setActive(a => step(a, -1)); }
    else if (k === 'Home') { e.preventDefault(); setActive(step(-1, 1)); }
    else if (k === 'End') { e.preventDefault(); setActive(step(opts.length, -1)); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(active); }
    else if (k.length === 1) {
      const now = Date.now(), t = typed.current;
      t.s = (now - t.t > 700 ? '' : t.s) + k.toLowerCase(); t.t = now;
      const hit = opts.findIndex(o => !o.disabled && o.text.toLowerCase().startsWith(t.s));
      if (hit >= 0) setActive(hit);
    }
  };

  return (
    <span className={'sel-wrap ' + className}>
      <button type="button" ref={btn} id={id} className={'sel' + (open ? ' open' : '')} disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={uid + 'l'} aria-label={ariaLabel}
        aria-activedescendant={open && active >= 0 ? `${uid}o${active}` : undefined}
        onClick={() => (open ? hide() : show())} onKeyDown={onKey}>
        <span className={'sel-val' + (sel < 0 || opts[sel].value === '' ? ' placeholder' : '')}>{sel >= 0 ? opts[sel].label : opts[0]?.label}</span>
        <ChevronDown size={16} className="sel-chev" aria-hidden="true" />
      </button>
      <select className="sel-native" tabIndex={-1} aria-hidden="true" required={required} name={name} value={val} onChange={() => {}}
        onInvalid={() => btn.current?.focus()} disabled={disabled}>
        {opts.map(o => <option key={o.value} value={o.value}>{o.text}</option>)}
      </select>
      {open && pos && createPortal(
        <ul ref={list} id={uid + 'l'} role="listbox" className={'sel-pop' + (pos.up ? ' up' : '')} tabIndex={-1}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.width, maxHeight: pos.maxH }}
          onMouseDown={e => e.preventDefault()}>
          {opts.map((o, i) => (
            <li key={o.value + i} id={`${uid}o${i}`} data-i={i} role="option" aria-selected={i === sel} aria-disabled={o.disabled || undefined}
              className={(i === sel ? 'is-sel ' : '') + (i === active ? 'is-act' : '')}
              onMouseEnter={() => !o.disabled && setActive(i)} onClick={() => pick(i)}>
              <Check size={14} className="sel-tick" aria-hidden="true" />{o.label}
            </li>
          ))}
        </ul>, document.body)}
    </span>
  );
}

/* ---------- LampStage: login/sign-up scene. Pulling the lamp's cord turns
   the light on and the glass form fades in under it; pulling again dims the
   room and hides the form. The light comes on by itself shortly after the
   page opens, so nobody is stuck in the dark. ---------- */
export function LampStage({ children }) {
  const [on, setOn] = useState(() => sessionStorage.getItem('maison-lamp') === 'on');
  const [tug, setTug] = useState(0);
  const formRef = useRef(null);
  useEffect(() => {
    if (sessionStorage.getItem('maison-lamp')) return;
    const t = setTimeout(() => { setTug(n => n + 1); setOn(true); sessionStorage.setItem('maison-lamp', 'on'); }, 650);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (on) { const t = setTimeout(() => formRef.current?.querySelector('input')?.focus({ preventScroll: true }), 420); return () => clearTimeout(t); }
  }, [on]);
  // where the cord is on screen, so the dark layer can leave it lit
  const svgRef = useRef(null);
  const [cord, setCord] = useState(null);
  useLayoutEffect(() => {
    const measure = () => {
      const r = svgRef.current?.getBoundingClientRect(); if (!r) return;
      const k = r.width / 220;
      setCord({ x: r.left + 150 * k, top: r.top + 156 * k, bead: r.top + 231 * k, r: 6 * k });
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(document.body);
    addEventListener('scroll', measure, { passive: true }); addEventListener('resize', measure);
    return () => { ro.disconnect(); removeEventListener('scroll', measure); removeEventListener('resize', measure); };
  }, []);
  const toggle = () => { setTug(n => n + 1); setOn(v => { sessionStorage.setItem('maison-lamp', v ? 'off' : 'on'); return !v; }); };
  return (
    <div className={'lamp-stage' + (on ? ' on' : '')}>
      <div className="lamp-col">
        <button type="button" className="lamp" onClick={toggle} aria-pressed={on} aria-label={on ? 'Turn the lamp off' : 'Turn the lamp on'}>
          <svg ref={svgRef} viewBox="0 0 220 430" aria-hidden="true">
            <defs>
              <linearGradient id="lamp-shade" x1="0" x2="1"><stop offset="0" className="ls-a" /><stop offset=".5" className="ls-b" /><stop offset="1" className="ls-a" /></linearGradient>
              <radialGradient id="lamp-bulb"><stop offset="0" stopColor="#fffaf0" /><stop offset=".6" stopColor="#f3e3b5" /><stop offset="1" stopColor="#e3c98f" /></radialGradient>
            </defs>
            <ellipse cx="110" cy="410" rx="58" ry="9" className="lamp-shadow" />
            <rect x="62" y="394" width="96" height="14" rx="7" className="lamp-metal" />
            <rect x="106" y="150" width="8" height="248" rx="4" className="lamp-metal" />
            <circle cx="110" cy="152" r="15" className="lamp-bulb" />
            <path d="M74 58 Q110 50 146 58 L188 150 Q110 164 32 150 Z" fill="url(#lamp-shade)" className="lamp-shade" />
            <path d="M32 150 Q110 164 188 150" className="lamp-rim" />
            <g className="lamp-cord" key={tug}>
              <line x1="150" y1="156" x2="150" y2="226" />
              <circle cx="150" cy="231" r="6" />
            </g>
          </svg>
          <span className="lamp-cone" aria-hidden="true" />
        </button>
        <p className="lamp-hint" aria-hidden="true">{on ? 'Pull the cord to dim the room' : 'Pull the cord to switch on the light'}</p>
      </div>
      {cord && createPortal(
        <div className={'room-dark' + (on ? '' : ' show')} aria-hidden="true"
          style={{ '--cx': cord.x + 'px', '--ct': cord.top + 'px', '--cl': (cord.bead - cord.top) + 'px', '--by': cord.bead + 'px', '--br': cord.r + 'px' }} />,
        document.body)}
      <div className="lamp-form" ref={formRef} inert={on ? undefined : ''}>{children}</div>
    </div>
  );
}

/* ---------- Storm and flood: feedback for the login and sign-up forms.
   storm(): wrong details. The card shakes, the room flickers dark, the lamp stutters.
   flood(): right details. Cream light washes out from the card over the whole
   screen; resolves when the screen is covered, then fades away by itself. ---------- */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function storm(card) {
  if (!card) return;
  card.classList.remove('storm'); void card.offsetWidth; card.classList.add('storm');
  card.addEventListener('animationend', () => card.classList.remove('storm'), { once: true });
  const stage = card.closest('.lamp-stage');
  if (stage) { stage.classList.remove('flicker'); void stage.offsetWidth; stage.classList.add('flicker'); setTimeout(() => stage.classList.remove('flicker'), 900); }
  const v = document.createElement('div'); v.className = 'fx-vignette'; document.body.append(v);
  setTimeout(() => v.remove(), 900);
}
export function flood(card) {
  const r = card?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2;
  const f = document.createElement('div'); f.className = 'fx-flood'; f.style.setProperty('--fx', x + 'px'); f.style.setProperty('--fy', y + 'px');
  document.body.append(f);
  const covered = calm() ? 120 : 620;
  return new Promise(res => setTimeout(() => {
    res();
    requestAnimationFrame(() => { f.classList.add('out'); setTimeout(() => f.remove(), 900); });
  }, covered));
}
