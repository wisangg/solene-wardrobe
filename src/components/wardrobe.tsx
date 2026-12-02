"use client";

/**
 * The wardrobe. One model stands full length in the middle, in front of a
 * giant headline, and the outfit cards keep turning slowly round her on a
 * small leaning oval: behind her at the back, in front at the front (the
 * turning pauses under the pointer). Choose a look and
 * the oval turns to bring its card to the front, then its three pieces
 * fly off the card onto her (each to where it is worn) and she changes
 * into them. It opens with the cards gathered small while a counter runs
 * up, then they spread out onto the oval.
 *
 * Written to port: one loop writes each card's place straight onto its
 * element; the look of everything is plain CSS (globals.css, wd- rules).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { LOOKS, WARDROBE, money } from "../data/looks";
import { useBag } from "./bag";

const N = LOOKS.length;
const SLOTS = N * 2; // every look sits on the oval twice, so it is full all the way round
const STEP = (Math.PI * 2) / SLOTS;
const two = (n: number) => String(n).padStart(2, "0");

type Flyer = { key: string; src: string; x: number; y: number; dx: number; dy: number; w: number; k: number };

export function Wardrobe() {
  const [worn, setWorn] = useState(0); // the look the model has on
  const [front, setFront] = useState(0); // the card standing at the front of the oval
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const { add } = useBag();
  const root = useRef<HTMLElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const models = useRef<(HTMLImageElement | null)[]>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const s = useRef({ rot: 0, target: 0, spread: 0.3, open: false, raf: 0, worn: 0, still: false, seen: false, hover: false, pending: -1, rest: 0, timers: [] as ReturnType<typeof setTimeout>[] });

  const look = LOOKS[worn];
  const total = look.pieces.reduce((n, p) => n + p.price, 0);

  /** put every card where the oval's turn says it is */
  const place = useCallback(() => {
    const el = root.current, st = s.current;
    if (!el) return;
    const W = el.clientWidth, H = el.clientHeight, narrow = W < 820;
    const rx = W * (narrow ? 0.36 : 0.27) * st.spread, ry = H * (narrow ? 0.1 : 0.14) * st.spread;
    const slant = (narrow ? -10 : -14) * (Math.PI / 180), cs = Math.cos(slant), sn = Math.sin(slant); // the oval leans
    const lift = (1 - st.spread) * H * (narrow ? 0.1 : 0.16); // while gathered, the cards sit higher, over the headline
    let best = 0, bestC = -2;
    for (let k = 0; k < SLOTS; k++) {
      const c = cards.current[k];
      if (!c) continue;
      const a = k * STEP - st.rot, cos = Math.cos(a), near = (cos + 1) / 2;
      const ox = Math.sin(a) * rx, oy = cos * ry;
      c.style.setProperty("--x", `${(ox * cs - oy * sn).toFixed(1)}px`);
      c.style.setProperty("--y", `${(ox * sn + oy * cs - lift).toFixed(1)}px`);
      c.style.setProperty("--s", ((0.62 + near * 0.42) * (0.45 + 0.55 * (st.spread - 0.3) / 0.7)).toFixed(3));
      c.style.setProperty("--o", (0.55 + near * 0.45).toFixed(2));
      // in front of the model when on the near half, behind her on the far half
      c.style.zIndex = String(cos > 0.12 ? 40 + Math.round(cos * 10) : 5 + Math.round(near * 10));
      if (cos > bestC) { bestC = cos; best = k; }
    }
    return best;
  }, []);

  /** the three pieces leave the front card and land on the model, each where it is worn */
  const launch = useCallback((slot: number) => {
    const el = root.current, st = s.current, card = cards.current[slot], lookIx = slot % N;
    const model = models.current[lookIx];
    if (!el || !card || !model || lookIx === st.worn) return;
    st.worn = lookIx;
    if (st.still) { setWorn(lookIx); return; }
    const box = el.getBoundingClientRect(), m = model.getBoundingClientRect();
    const imgs = [...card.querySelectorAll<HTMLImageElement>(".wd-set img")];
    setFlyers(LOOKS[lookIx].pieces.map((p, k) => {
      const r = (imgs[k] ?? card).getBoundingClientRect();
      const x = r.left + r.width / 2 - box.left, y = r.top + r.height / 2 - box.top;
      return { key: `${lookIx}-${k}-${Date.now()}`, src: p.image, x, y, w: r.width, k,
        dx: m.left + (m.width * p.spot[0]) / 100 - box.left - x, dy: m.top + (m.height * p.spot[1]) / 100 - box.top - y };
    }));
    card.classList.add("is-giving");
    st.timers.push(setTimeout(() => setWorn(lookIx), 620)); // she changes as they land
    st.timers.push(setTimeout(() => { setFlyers([]); card.classList.remove("is-giving"); }, 1500));
  }, []);

  const loop = useCallback(() => {
    const st = s.current;
    st.raf = 0;
    let moving = false;
    if (st.open && st.spread < 1) { st.spread = Math.min(1, st.spread + (1 - st.spread) * 0.07 + 0.002); moving = true; }
    if (!st.open) { st.rot += 0.012; st.target = st.rot; moving = true; } // gathered and waiting: they mill round
    if (st.open && st.pending >= 0) {
      // a look has been chosen: its card is brought round to the front
      const d = st.target - st.rot;
      if (Math.abs(d) > 0.004) { st.rot += d * 0.085; moving = true; }
      else {
        st.rot = st.target;
        launch(st.pending); // arrived: its pieces fly to her
        st.pending = -1;
        st.rest = performance.now() + 1700; // the oval waits while she changes
        moving = true;
      }
    } else if (st.open && !st.still) {
      // otherwise the oval keeps turning slowly, pausing under the pointer so a card can be picked
      if (!st.hover && performance.now() > st.rest) st.rot += 0.0022;
      st.target = st.rot;
      moving = true;
    }
    const best = place();
    if (best !== undefined) setFront(best);
    if (moving && st.seen) st.raf = requestAnimationFrame(loop);
  }, [place, launch]);
  const kick = useCallback(() => { if (!s.current.raf) s.current.raf = requestAnimationFrame(loop); }, [loop]);

  /* the opening: a counter runs up while the cards mill round gathered, then they spread onto the oval */
  useEffect(() => {
    const el = root.current, st = s.current;
    if (!el) return;
    st.still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    place();
    let raf = 0;
    const openUp = () => {
      st.open = true;
      st.target = st.rot;
      setReady(true);
      kick();
    };
    let begun = false;
    const io = new IntersectionObserver((e) => {
      st.seen = e[0].isIntersecting;
      if (!st.seen) return;
      if (begun) { kick(); return; } // back in view: it carries on turning
      begun = true;
      if (st.still) { st.spread = 1; setPct(100); openUp(); return; }
      kick();
      const t0 = performance.now();
      const run = (now: number) => {
        const k = Math.min(1, (now - t0) / 1400);
        setPct(Math.round((1 - Math.pow(1 - k, 2)) * 100));
        if (k < 1) raf = requestAnimationFrame(run);
        else openUp();
      };
      raf = requestAnimationFrame(run);
    }, { threshold: 0.35 });
    io.observe(el);
    const ro = new ResizeObserver(() => place());
    ro.observe(el);
    return () => { io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(st.raf); st.timers.forEach(clearTimeout); };
  }, [place, kick]);

  /** turn the oval so that card `slot` comes to the front, the short way round */
  const bring = useCallback((slot: number) => {
    const st = s.current;
    if (!st.open) return;
    let d = (slot * STEP - st.rot) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    st.target = st.rot + d;
    st.pending = slot;
    kick();
  }, [kick]);
  /** the next (or previous) look: whichever of its two cards is nearer the front is brought round */
  const stepBy = (n: number) => {
    const st = s.current, want = (((st.worn + n) % N) + N) % N;
    const dist = (k: number) => { const d = Math.abs(((k * STEP - st.rot) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); return d; };
    bring(dist(want) <= dist(want + N) ? want : want + N);
  };

  const buy = () =>
    add(
      look.pieces.map((p) => ({ p, v: p.variants.find((x) => x.available) ?? p.variants[0] })).filter(({ v }) => v.available).map(({ p, v }) => ({ id: v.id, title: p.title, size: v.title })),
      `${look.name} added to your bag`,
    );

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); stepBy(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); stepBy(-1); }
  };
  const onDown = (e: React.PointerEvent) => { swipe.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: React.PointerEvent) => {
    const d = swipe.current;
    swipe.current = null;
    if (!d || e.pointerType === "mouse") return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) stepBy(dx < 0 ? 1 : -1);
  };

  return (
    <section
      ref={root}
      className={`wd${ready ? " is-ready" : ""}`}
      style={{ "--tone": look.tone } as React.CSSProperties}
      tabIndex={0}
      aria-label="The wardrobe"
      onKeyDown={onKey}
      onPointerDown={onDown}
      onPointerUp={onUp}
    >
      <div className="rw-grain" aria-hidden="true" />

      <h2 className="wd-title" aria-label={WARDROBE.title.replace("\n", " ")}>
        {WARDROBE.title.split("\n").map((l) => <span key={l}><i>{l}</i></span>)}
      </h2>

      <span className="wd-oval" aria-hidden="true" />

      {/* the outfit cards on their oval */}
      <div className="wd-orbit">
        {Array.from({ length: SLOTS }, (_, k) => {
          const l = LOOKS[k % N];
          return (
            <button
              key={k}
              ref={(el) => { cards.current[k] = el; }}
              type="button"
              className={`wd-card${k % N === worn ? " is-on" : ""}${k === front ? " is-front" : ""}`}
              aria-label={`Wear ${l.name}`}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") s.current.hover = true; }}
              onPointerLeave={() => { s.current.hover = false; }}
              onClick={() => bring(k)}
            >
              <span className="wd-set">
                {l.pieces.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.handle} src={p.image} alt="" draggable={false} />
                ))}
              </span>
              <span className="wd-label">{l.name}</span>
            </button>
          );
        })}
      </div>

      {/* the model, in every look; only the one she has on shows */}
      <div className="wd-model" aria-hidden="true">
        <span className="wd-shadow" />
        {LOOKS.map((l, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={l.name} ref={(el) => { models.current[i] = el; }} className={i === worn ? "is-on" : ""} src={l.model} alt="" draggable={false} />
        ))}
      </div>

      {/* pieces on their way from the card to the model */}
      <div className="wd-fly" aria-hidden="true">
        {flyers.map((f) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f.key} src={f.src} alt="" style={{ left: f.x, top: f.y, width: f.w, "--dx": `${f.dx.toFixed(1)}px`, "--dy": `${f.dy.toFixed(1)}px`, "--k": f.k } as React.CSSProperties} />
        ))}
      </div>

      <p className="wd-load" aria-hidden="true"><span>Loading looks</span><b>{String(pct).padStart(3, "0")}<i>%</i></b></p>

      {/* what she is wearing */}
      <div className="wd-info" key={`info-${worn}`}>
        <p className="wd-count"><span>{two(worn + 1)}</span> <span>/ {two(N)} · {WARDROBE.season}</span></p>
        <h3 className="wd-name"><span>The {look.name} set</span></h3>
        <p className="wd-line">{look.line}</p>
        <p className="wd-price">{money(total)} <span>{look.pieces.length} pieces</span></p>
        <div className="wd-actions">
          <button type="button" className="rw-all wd-add" onClick={buy}><span>Add to bag</span></button>
          <button type="button" className="wd-next" onClick={() => stepBy(1)}>
            <span>Next</span>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
        </div>
      </div>

      <aside className="wd-wearing" key={`wearing-${worn}`} aria-label="Now wearing">
        <p className="wd-wearing-top">Now wearing</p>
        <ul role="list">
          {look.pieces.map((p) => <li key={p.handle}><span>{p.title}</span><span>{money(p.price)}</span></li>)}
        </ul>
      </aside>
    </section>
  );
}
