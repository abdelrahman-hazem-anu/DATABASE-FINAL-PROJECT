import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import './intro.css';

const TOTAL = 4.9;
const SCROLL_KEYS = [' ', 'Home', 'End', 'PageDown', 'PageUp', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const REDUCE = '(prefers-reduced-motion: reduce)';
const clamp = x => Math.max(0, Math.min(1, x));
const jump = (top = 0) => window.scrollTo({ top, behavior: 'instant' });

let finishedHere = false;
function seen() {
  try { return finishedHere || sessionStorage.getItem('maison-intro') === '1'; }
  catch { return finishedHere; }
}
function remember() {
  finishedHere = true;
  try { sessionStorage.setItem('maison-intro', '1'); } catch { /* private browsing */ }
}

export function Intro({ route, setRoute, admin, children }) {
  const [phase, setPhase] = useState('off');
  const [run, setRun] = useState(0);
  const [still, setStill] = useState(false);
  const destination = useRef(null), leaving = useRef(false);
  const restoration = useRef(null), focusPath = useRef(null);
  const home = route.path === '/' && !admin;
  const playing = home && phase === 'playing';
  const mounted = home && phase !== 'off';

  // Navigation and failure both bypass the dissolve and invalidate its timer.
  const close = useCallback((focus = false) => {
    remember();
    leaving.current = false;
    destination.current = null;
    focusPath.current = focus ? '/' : null;
    setPhase('off');
  }, []);
  const fail = useCallback(() => { close(true); jump(); }, [close]);

  useLayoutEffect(() => {
    if (!home) {
      if (phase !== 'off') close();
      return;
    }
    const replay = route.query.intro === '1';
    if (replay) {
      const { intro, ...query } = route.query;
      const rest = new URLSearchParams(query).toString();
      history.replaceState(history.state, '', '#/' + (rest ? '?' + rest : ''));
      setRoute({ path: '/', query });
    }
    if (replay || (phase === 'off' && !seen())) {
      if (!Element.prototype.animate || !window.matchMedia || !('inert' in HTMLElement.prototype)) {
        remember();
        return;
      }
      destination.current = focusPath.current = null;
      leaving.current = false;
      setStill(matchMedia(REDUCE).matches);
      setRun(n => n + 1);
      setPhase('playing');
    }
  }, [route, setRoute, home, phase, close]);

  const finish = useCallback((to = null) => {
    if (leaving.current) return;
    leaving.current = true;
    remember();
    destination.current = to;
    setPhase('leaving');
  }, []);

  useLayoutEffect(() => {
    const navigate = () => {
      if (mounted) close();
      // History entries retain their own restoration setting.
      if (restoration.current && history.scrollRestoration === 'manual') {
        history.scrollRestoration = restoration.current;
      }
    };
    addEventListener('popstate', navigate);
    return () => removeEventListener('popstate', navigate);
  }, [mounted, close]);

  useLayoutEffect(() => {
    if (!mounted) return;
    const preference = matchMedia(REDUCE);
    const change = () => setStill(preference.matches);
    const resume = e => { if (e.persisted) close(); };
    const old = history.scrollRestoration;
    const hide = () => {
      remember();
      history.scrollRestoration = old;
    };
    restoration.current = old;
    history.scrollRestoration = 'manual';
    if (preference.addEventListener) preference.addEventListener('change', change);
    else preference.addListener?.(change);
    addEventListener('pagehide', hide);
    addEventListener('pageshow', resume);
    return () => {
      history.scrollRestoration = old;
      if (preference.removeEventListener) preference.removeEventListener('change', change);
      else preference.removeListener?.(change);
      removeEventListener('pagehide', hide);
      removeEventListener('pageshow', resume);
    };
  }, [mounted, close]);

  useLayoutEffect(() => {
    if (!mounted) return;
    jump();
    if (playing) {
      const escape = e => { if (e.key === 'Escape') finish(); };
      addEventListener('keydown', escape);
      return () => removeEventListener('keydown', escape);
    }
    const block = e => {
      if (e.type !== 'keydown' || e.key === 'Tab' || SCROLL_KEYS.includes(e.key)) e.preventDefault();
    };
    const pin = () => { if (leaving.current && window.scrollY) jump(); };
    addEventListener('wheel', block, { passive: false });
    addEventListener('touchmove', block, { passive: false });
    addEventListener('keydown', block, true);
    addEventListener('scroll', pin);
    const timer = setTimeout(() => {
      if (!leaving.current) return;
      pin();
      const to = destination.current;
      close();
      if (to) location.hash = to;
      focusPath.current = to ? to.slice(1) : '/';
    }, still ? 350 : 1100);
    return () => {
      clearTimeout(timer);
      removeEventListener('wheel', block);
      removeEventListener('touchmove', block);
      removeEventListener('keydown', block, true);
      removeEventListener('scroll', pin);
    };
  }, [mounted, playing, run, still, finish, close]);

  useLayoutEffect(() => {
    if (mounted || focusPath.current !== route.path) return;
    const main = document.querySelector('main');
    if (main) {
      focusPath.current = null;
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  });
  useLayoutEffect(() => { document.dispatchEvent(new Event('film-hold')); }, [playing]);

  return <>
    <div className={playing ? 'film-held' : mounted && !still ? 'film-release' : 'film-store'} inert={mounted ? '' : undefined}>
      {children}
    </div>
    {mounted && <Stage key={run} still={still} playing={playing} finish={finish} fail={fail} />}
  </>;
}

const scents = [
  {
    house: 'Versace', name: 'Eros', id: 46, start: 0, end: .9,
    copy: 'Mint, green apple and vanilla. Loud, sweet and made for nights out.',
    notes: ['Mint, apple, lemon', 'Geranium, tonka bean', 'Vanilla, cedar']
  },
  {
    house: 'Jean Paul Gaultier', name: 'Scandal', id: 24, start: 1.75, end: 2.65,
    copy: 'Honey and gardenia over patchouli, under the gold legs on the cap.',
    notes: ['Blood orange, mandarin', 'Honey, gardenia, jasmine', 'Patchouli, beeswax']
  },
  {
    house: 'Jean Paul Gaultier', name: 'Ultra Male', id: 13, start: 3.5, end: 4.3,
    copy: 'Juicy pear and lavender on a dark, sweet vanilla base.',
    notes: ['Pear, lavender, mint', 'Cinnamon, sage', 'Vanilla, amber']
  }
];

function Line({ children }) {
  return <span className="film-mask"><span>{children}</span></span>;
}

function Stage({ playing, still, finish, fail }) {
  const stage = useRef(null), track = useRef(null), engine = useRef(null);
  useLayoutEffect(() => {
    const root = stage.current;
    delete root.dataset.ready;
    const film = startFilm(root, track.current, still, finish, fail);
    if (!film) return;
    engine.current = film;
    window.__intro = film.controls;
    return () => {
      film.stop();
      engine.current = null;
      delete window.__intro;
    };
  }, [still, finish, fail]);

  useLayoutEffect(() => {
    if (!playing) {
      stage.current.focus({ preventScroll: true });
      engine.current?.leave();
    }
  }, [playing, still]);

  function follow(e) {
    const link = e.target.closest('a');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    finish(link.hash);
  }

  return <>
    {playing && !still && <div className="film-track" aria-hidden="true" ref={track} />}
    <div className={'film-stage' + (playing ? '' : ' film-out')} ref={stage}
      tabIndex={-1} onClick={follow}>
      <div className="film-frame" inert={playing ? undefined : ''}>
        <canvas aria-hidden="true" />
        <div className="film-bar">
          <span className="film-wordmark">Maison</span>
          <button className="film-skip" onClick={() => finish()}>Skip intro <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
        <h1 className="film-heading">Maison fragrances</h1>
        {!still && <>
          <nav className="film-nav" aria-label="Featured fragrances">
            {scents.map(({ name, start }) => <button key={name} onClick={() => engine.current.controls.seek(start)}>
              {name}<span aria-hidden="true"><i /></span>
            </button>)}
          </nav>
          <div className="film-cue" aria-hidden="true">Scroll <ArrowDown size={17} strokeWidth={1.4} /></div>
          {scents.map(({ house, name, id, copy, notes }, i) =>
            <section key={id} className={'film-block film-scent film-scent-' + i}>
              <p className="film-house"><Line>{house}</Line></p>
              <h2 className="film-name">{name.split(' ').map(word => <Line key={word}>{word}</Line>)}</h2>
              <p className="film-copy"><Line>{copy}</Line></p>
              <dl className="film-notes">
                {notes.map((note, j) => <div key={note}>
                  <dt><Line>{['First', 'Then', 'Stays'][j]}</Line></dt><dd><Line>{note}</Line></dd>
                </div>)}
              </dl>
              <Line><a className="film-link" href={'#/p/' + id}>View {name} <ArrowRight size={18} aria-hidden="true" /></a></Line>
            </section>)}
        </>}
        <section className="film-block film-end">
          <h2><Line>Fifty fragrances.</Line><em><Line>Ten houses.</Line></em></h2>
          <div className="film-action"><Line><button onClick={() => finish()}>Enter Maison <ArrowRight size={18} aria-hidden="true" /></button></Line></div>
        </section>
      </div>
    </div>
  </>;
}

function ease(x, a, b) {
  const t = clamp((x - a) / (b - a));
  return t * t * t * (10 + t * (6 * t - 15));
}

// Scrub paused animations. The masks, including the two halves of each note,
// share one clock and never have to measure a line of type.
function captions(root, still, animations) {
  const nav = root.querySelector('.film-nav'), cue = root.querySelector('.film-cue');
  const buttons = root.querySelectorAll('.film-nav button');
  const fills = Array.from(buttons, button => {
    const fill = button.querySelector('i').animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 1000, fill: 'both' });
    animations.push(fill);
    fill.pause();
    return fill;
  });
  const blocks = Array.from(root.querySelectorAll('.film-block'), (block, i) => {
    const lines = Array.from(block.querySelectorAll('.film-mask > span'), (line, j) => {
      const animation = line.animate({
        transform: ['translateY(105%)', 'translateY(0)', 'translateY(-105%)'],
        opacity: [0, 1, 0]
      }, { duration: 2000, fill: 'both' });
      animations.push(animation);
      animation.pause();
      const row = line.closest('.film-notes > div');
      const order = row ? 3 + (i === 2 ? 1 : 0) + Array.prototype.indexOf.call(row.parentNode.children, row)
        : line.querySelector('a') ? 7 : j;
      return { animation, delay: order / 7 };
    });
    return { block, lines };
  });

  const skip = root.querySelector('.film-skip');
  function disable(el, hidden) {
    if (el.inert === hidden) return;
    if (hidden && el.contains(document.activeElement)) skip.focus({ preventScroll: true });
    el.inert = hidden;
  }
  return (s, time) => {
    const active = s < 1.325 ? 0 : s < 3.075 ? 1 : s < 4.52 ? 2 : 3;
    if (nav) {
      cue.style.opacity = ease(s, .32, 0);
      // Step aside while a bottle passes over it.
      const calm = 1 - ease(s, .98, 1.12) * ease(s, 1.72, 1.58) - ease(s, 2.73, 2.87) * ease(s, 3.47, 3.33);
      const opacity = ease(s, 4.55, 4.27) * calm;
      nav.style.opacity = opacity;
      disable(nav, active === 3 || opacity < .05);
    }
    for (let i = 0; i < blocks.length; i++) {
      const { block, lines } = blocks[i], scent = still ? null : scents[i];
      const duration = scent ? .225 : .14;
      const start = scent ? scent.start - duration : 4.735;
      const end = scent ? scent.end - .04 : 6;
      if (scent) {
        if (i === active) buttons[i].setAttribute('aria-current', 'step');
        else buttons[i].removeAttribute('aria-current');
        fills[i].currentTime = 1000 * ease(s, scent.start - .3, scent.end + .15);
      }
      disable(block, !still && (active !== i || s < start + duration * .6 || s > end + .08 || (!i && time < .67 && s < .11)));
      const visible = s >= start && s < end + .23;
      block.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) continue;
      const enter = !i && !still ? Math.max(time / 1.03, s / .17) : (s - start) / duration;
      const leave = (s - end) / .23;
      block.style.opacity = ease(enter, 0, .45) * ease(leave, 1, .5);
      for (let j = 0; j < lines.length; j++) {
        const { animation, delay } = lines[j];
        const a = delay * .38;
        animation.currentTime = 1000 * (ease(enter, a, a + .62) + ease(leave, a, a + .62));
      }
    }
  };
}

function startFilm(root, track, still, finish, shutdown) {
  const canvas = root.querySelector('canvas'), animations = [];
  let words, timeout;
  let scene, last = 0, time = 0, opening = 0, exit = -1, raf = 0;
  let unit = 0, s = still ? TOTAL : 0, target = s, previous = -1;
  let ready = false, stopped = false, bottom = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timeout);
    cancelAnimationFrame(raf);
    removeEventListener('resize', onResize);
    removeEventListener('scroll', scroll);
    document.removeEventListener('visibilitychange', resume);
    canvas.removeEventListener('webglcontextlost', fail);
    animations.forEach(animation => animation.cancel());
    scene?.dispose();
  }
  function fail() {
    if (stopped) return;
    try { stop(); } finally { shutdown(); }
  }
  function guard(fn) {
    return (...args) => {
      if (stopped) return;
      try { fn(...args); } catch { fail(); }
    };
  }
  const onResize = guard(resize), frame = guard(tick);

  function scroll() {
    if (!track || exit >= 0) return;
    bottom = window.scrollY >= unit * TOTAL - 1;
    target = bottom ? TOTAL : Math.max(0, window.scrollY / unit);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) throw new Error('Empty film viewport');
    if (track && exit < 0) {
      const old = unit;
      unit = h;
      const viewport = CSS.supports('height', '100dvh') ? '100dvh' : innerHeight + 'px';
      track.style.height = 'calc(' + viewport + ' + ' + Math.round(unit * TOTAL) + 'px)';
      if (unit !== old) jump(target * unit);
      scroll();
    }
    scene?.resize(w, h);
    if (still && ready) draw(0);
  }
  function draw(dt) {
    const arrival = 1 - (1 - ease(opening, 0, 1.4)) * (1 - ease(s, 0, .27));
    scene.draw(s, time, arrival, ease(exit, 0, 1.05), dt);
    if (!root.hasAttribute('data-ready')) {
      root.dataset.ready = '';
      document.dispatchEvent(new Event('film-hold'));
    }
  }
  function tick(now) {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    if (exit >= 0) exit += dt;
    if (!still) {
      time += dt;
      if (ready) opening += dt;
      if (exit < 0) {
        s += (target - s) * (1 - Math.exp(-Math.min(dt, .1) * 20));
        if (Math.abs(s - target) < .0001) s = target;
        if (bottom && s >= TOTAL - .012) finish();
      }
    }
    if (s !== previous || time - dt < 1.2) words(s, time);
    previous = s;
    if (ready) draw(dt);
    if (!still && !stopped) raf = requestAnimationFrame(frame);
  }
  function resume() {
    cancelAnimationFrame(raf);
    last = 0;
    if (!document.hidden && !stopped) raf = requestAnimationFrame(frame);
  }

  try {
    root.querySelector('.film-skip').focus({ preventScroll: true });
    timeout = setTimeout(fail, 6000);
    words = captions(root, still, animations);
    resize();
    words(s, 0);
    resume();
    addEventListener('resize', onResize);
    addEventListener('scroll', scroll, { passive: true });
    document.addEventListener('visibilitychange', resume);
    canvas.addEventListener('webglcontextlost', fail);
  } catch {
    fail();
    return;
  }
  import('./intro-film.js').then(async ({ createFilm }) => {
    if (stopped || exit >= 0) return;
    scene = createFilm(canvas);
    // Observe the decodes even if resize or preview fails before the await.
    scene.ready.catch(fail);
    resize();
    if (!still && !document.hidden) scene.preview();
    await scene.ready;
    if (stopped || exit >= 0) return;
    clearTimeout(timeout);
    ready = true;
    resume();
  }).catch(fail);

  return {
    controls: {
      get state() {
        const beat = s < 1.325 ? 'Eros' : s < 3.075 ? 'Scandal' : s < 4.52 ? 'Ultra Male' : 'Maison';
        return { s, beat, angles: scene?.angles.slice() || [0, 0, 0] };
      },
      seek: guard((at, instant = false) => {
        if (still || exit >= 0 || !Number.isFinite(at)) return;
        const value = TOTAL * clamp(at / TOTAL);
        if (!instant) {
          window.scrollTo({ top: Math.round(value * unit), behavior: 'smooth' });
          return;
        }
        jump(value * unit);
        target = s = value;
        bottom = s === TOTAL;
        opening = time = Math.max(1.4, time);
        words(s, time);
        if (ready) draw(0);
      }),
      finish: () => finish()
    },
    leave() { exit = 0; },
    stop
  };
}
