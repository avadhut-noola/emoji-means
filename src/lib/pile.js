/* The emoji pile: a small circle-physics engine drawn on one canvas.
   Circles only, so contacts are cheap and there is no physics library to download. */

const SUBSTEPS = 2;
const ITERATIONS = 8;
const FRICTION = 0.35;
const MAX_SPEED = 2600;
const FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

const GRAVITY = { earth: 2000, moon: 260, flipped: -2000 };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export class Pile {
  constructor(canvas, { pool, reduced, onHover, onPick, onThrow }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.pool = pool;
    this.reduced = reduced;
    this.on = { hover: onHover, pick: onPick, throw: onThrow };
    this.bodies = [];
    this.sprites = new Map();
    this.gravity = "earth";
    this.shelf = null; // the search field, as a capsule emojis can land on
    this.shelfActive = false;
    this.held = null;
    this.hovered = null;
    this.pointer = { x: 0, y: 0 };
    this.filtering = false;
    this.running = false;
    this.visible = true;
    this.calm = 0;
    this.frame = this.frame.bind(this);
    this.resize();
    this.fill();
    this.listen();
  }

  /* ---------- setup ---------- */

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const narrow = width < 700;
    const stretch = this.w ? width / this.w : 1; // spread the pile out with the window
    this.w = width;
    this.h = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    const base = narrow ? 23 : clamp(width / 42, 26, 36);
    if (base !== this.base) {
      const ratio = this.base ? base / this.base : 1;
      this.base = base;
      this.sprites.clear();
      for (const b of this.bodies) b.r *= ratio;
    }
    for (const b of this.bodies) {
      b.x = clamp(b.x * stretch, b.r, width - b.r);
      b.y = Math.min(b.y, height - b.r);
    }
    this.wake();
  }

  fill() {
    const area = this.w * Math.min(this.h * 0.24, 230) * 0.82;
    const count = clamp(Math.round(area / (Math.PI * this.base * this.base)), 26, 150);
    const deck = [...this.pool].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      const b = this.makeBody(deck[i % deck.length]);
      b.y = -b.r - Math.random() * this.h * 1.3;
      this.bodies.push(b);
    }
    if (this.reduced) {
      for (let i = 0; i < 360; i++) this.step(1 / 60);
      this.shelfActive = true;
      this.draw();
    } else {
      // Let the first rain fall past the search field before the field turns solid.
      this.shelfTimer = setTimeout(() => {
        this.shelfActive = true;
      }, 2400);
      this.wake();
    }
  }

  makeBody(entry, scale) {
    const r = this.base * (scale ?? 0.82 + Math.random() * 0.4);
    return {
      entry, r, x: r + Math.random() * (this.w - 2 * r), y: 0, vx: (Math.random() - 0.5) * 80, vy: 0,
      a: (Math.random() - 0.5) * 1.6, spin: 0, scale: 1, alpha: 1, target: null, ttl: Infinity,
    };
  }

  destroy() {
    this.running = false;
    this.dead = true;
    clearTimeout(this.shelfTimer);
    this.abort.abort();
  }

  setVisible(v) {
    this.visible = v;
    if (v) this.wake();
  }

  /* ---------- things the page can ask for ---------- */

  setGravity(mode) {
    this.gravity = mode;
    // A nudge breaks the arches that would otherwise hold a sleeping pile in place.
    for (const b of this.bodies) {
      b.vx += (Math.random() - 0.5) * 160;
      if (mode === "moon") b.vy -= 260 + Math.random() * 260;
    }
    this.wake();
  }

  kick(power = 1) {
    const up = this.gravity === "flipped" ? 1 : -1;
    for (const b of this.bodies) {
      if (b.target) continue;
      b.vy += up * power * (500 + Math.random() * 700);
      b.vx += (Math.random() - 0.5) * 900 * power;
      b.spin += (Math.random() - 0.5) * 12 * power;
    }
    this.wake();
  }

  /** One emoji near x jumps, to show that the pile is alive. */
  hopNear(x) {
    if (this.reduced) return;
    const free = this.bodies.filter((b) => !b.target && b.y > 0);
    const top = free
      .filter((b) => Math.abs(b.x - x) < 160)
      .sort((a, b) => a.y - b.y)[0];
    if (!top) return;
    top.vy -= 620;
    top.spin += 5;
    this.wake();
  }

  drop(entry) {
    const b = this.makeBody(entry, 2.1);
    b.x = this.w * 0.62;
    b.y = -b.r * 2;
    b.vy = 300;
    this.bodies.push(b);
    this.wake();
  }

  rain(entry, count = 24) {
    for (let i = 0; i < count; i++) {
      const b = this.makeBody(entry);
      b.y = -b.r - Math.random() * 700;
      b.ttl = 9 + Math.random() * 2;
      this.bodies.push(b);
    }
    this.wake();
  }

  /** Lift matching emojis out of the pile and line them up inside `slot`. */
  summon(entries, slot) {
    for (const b of this.bodies) b.wanted = false;
    this.filtering = Boolean(entries);
    const R = this.base * 0.98;
    const gap = 8;
    const room = slot ? Math.max(1, Math.floor((slot.width + gap) / (2 * R + gap))) : 0;
    const chosen = (entries ?? []).slice(0, room);

    chosen.forEach((entry, i) => {
      let body =
        this.bodies.find((b) => b.entry.id === entry.id && !b.wanted) ??
        // Not in the pile yet, so the deepest spare emoji changes its face on the way up.
        this.bodies.filter((b) => !b.target && !b.wanted && b !== this.held).sort((a, b) => b.y - a.y)[0];
      if (!body) return;
      body.entry = entry;
      body.wanted = true;
      body.target = { x: slot.left + R + i * (2 * R + gap), y: slot.top + slot.height / 2, scale: R / body.r };
    });
    for (const b of this.bodies) {
      if (!b.wanted && b.target) {
        b.target = null;
        b.vy = 0;
      }
    }
    this.wake();
  }

  /* ---------- simulation ---------- */

  wake() {
    this.calm = 0;
    if (this.running || this.dead || !this.visible) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  frame(now) {
    if (this.dead || !this.visible) {
      this.running = false;
      return;
    }
    const dt = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    if (dt > 0) this.step(dt);
    this.draw();

    let energy = 0;
    for (const b of this.bodies) energy = Math.max(energy, Math.abs(b.vx) + Math.abs(b.vy));
    this.calm = energy < 26 && !this.held ? this.calm + 1 : 0;
    const temporary = this.bodies.some((b) => b.ttl !== Infinity);
    if (this.calm > 45 && !temporary) {
      this.running = false; // everything has settled, so stop using the battery
      return;
    }
    requestAnimationFrame(this.frame);
  }

  step(dt) {
    const h = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) this.substep(h);
    const ease = 1 - Math.exp(-dt * 12);
    for (const b of this.bodies) {
      const grow = b === this.hovered && !this.held ? 1.16 : 1;
      b.scale += ((b.target?.scale ?? 1) * grow - b.scale) * ease;
      b.alpha += ((this.filtering && !b.target ? 0.3 : 1) - b.alpha) * ease;
      if (b.ttl !== Infinity) {
        b.ttl -= dt;
        if (b.ttl < 0.5) b.alpha = Math.max(0, b.ttl * 2);
      }
    }
    if (this.bodies.some((b) => b.ttl <= 0)) this.bodies = this.bodies.filter((b) => b.ttl > 0);
  }

  substep(h) {
    const bodies = this.bodies;
    const g = GRAVITY[this.gravity];

    for (const b of bodies) {
      if (b === this.held) {
        b.vx = clamp((this.pointer.x - b.x) * 28, -MAX_SPEED, MAX_SPEED);
        b.vy = clamp((this.pointer.y - b.y) * 28, -MAX_SPEED, MAX_SPEED);
        b.spin += (b.vx * 0.004 - b.spin) * 0.1;
      } else if (b.target) {
        b.vx += ((b.target.x - b.x) * 130 - b.vx * 19) * h;
        b.vy += ((b.target.y - b.y) * 130 - b.vy * 19) * h;
        b.spin = 0;
        b.a += (0 - b.a) * Math.min(1, h * 9);
      } else {
        b.vy += g * h;
        b.vx *= 1 - 0.25 * h;
        b.spin *= 1 - 1.6 * h;
      }
    }

    // Contact list for this substep. A few thousand pair checks cost less than keeping a grid.
    const contacts = [];
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (a.target) continue;
      this.wallContacts(a, contacts);
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (b.target) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reach = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= reach * reach) continue;
        const d = Math.sqrt(d2) || 0.01;
        contacts.push({ a, b, nx: dx / d, ny: dy / d, depth: reach - d });
      }
    }

    for (const c of contacts) {
      const vn = this.normalSpeed(c);
      c.bounce = vn < -140 ? -vn * 0.32 : 0;
      c.sum = 0;
    }
    for (let k = 0; k < ITERATIONS; k++) for (const c of contacts) this.solve(c);

    for (const b of bodies) {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > MAX_SPEED) {
        b.vx *= MAX_SPEED / speed;
        b.vy *= MAX_SPEED / speed;
      }
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.a += b.spin * h;
    }

    for (const { a, b, nx, ny, depth } of contacts) {
      const push = Math.max(depth - 0.6, 0) * 0.35;
      const ia = a === this.held ? 0 : 1 / (a.r * a.r);
      const ib = !b || b === this.held ? 0 : 1 / (b.r * b.r);
      if (!(ia + ib)) continue;
      const k = push / (ia + ib);
      a.x -= nx * k * ia;
      a.y -= ny * k * ia;
      if (b) {
        b.x += nx * k * ib;
        b.y += ny * k * ib;
      }
    }
  }

  wallContacts(a, out) {
    const { w, h } = this;
    if (a.y + a.r > h) out.push({ a, b: null, nx: 0, ny: 1, depth: a.y + a.r - h });
    if (a.x - a.r < 0) out.push({ a, b: null, nx: -1, ny: 0, depth: a.r - a.x });
    if (a.x + a.r > w) out.push({ a, b: null, nx: 1, ny: 0, depth: a.x + a.r - w });
    if (this.gravity === "flipped" && a.y - a.r < 0) out.push({ a, b: null, nx: 0, ny: -1, depth: a.r - a.y });

    const s = this.shelfActive && a !== this.held && this.shelf;
    if (!s) return;
    const px = clamp(a.x, s.left + s.radius, s.right - s.radius);
    const dx = px - a.x;
    const dy = s.y - a.y;
    const d = Math.hypot(dx, dy) || 0.01;
    if (d < a.r + s.radius) out.push({ a, b: null, nx: dx / d, ny: dy / d, depth: a.r + s.radius - d });
  }

  normalSpeed({ a, b, nx, ny }) {
    return ((b?.vx ?? 0) - a.vx) * nx + ((b?.vy ?? 0) - a.vy) * ny;
  }

  solve(c) {
    const { a, b, nx, ny } = c;
    const ia = a === this.held ? 0 : 1 / (a.r * a.r);
    const ib = !b || b === this.held ? 0 : 1 / (b.r * b.r);
    const im = ia + ib;
    if (!im) return;

    const before = c.sum;
    c.sum = Math.max(0, before + (c.bounce - this.normalSpeed(c)) / im);
    const j = c.sum - before;
    a.vx -= nx * j * ia;
    a.vy -= ny * j * ia;
    if (b) {
      b.vx += nx * j * ib;
      b.vy += ny * j * ib;
    }

    // Friction, which is also what makes emojis roll.
    const tx = -ny;
    const ty = nx;
    const slip =
      ((b?.vx ?? 0) - a.vx) * tx + ((b?.vy ?? 0) - a.vy) * ty - (a.spin * a.r + (b ? b.spin * b.r : 0));
    const jt = clamp(-slip / (im * 3), -FRICTION * c.sum, FRICTION * c.sum) * 0.5;
    a.vx -= tx * jt * ia;
    a.vy -= ty * jt * ia;
    a.spin -= (2 * jt * ia) / a.r;
    if (b) {
      b.vx += tx * jt * ib;
      b.vy += ty * jt * ib;
      b.spin -= (2 * jt * ib) / b.r;
    }
  }

  /* ---------- drawing ---------- */

  sprite(entry) {
    let s = this.sprites.get(entry.id);
    if (s) return s;
    const size = Math.ceil(this.base * 1.3 * 2 * this.dpr);
    s = document.createElement("canvas");
    s.width = s.height = size;
    const c = s.getContext("2d");
    c.textBaseline = "alphabetic";
    c.font = `100px ${FONT}`;
    const m = c.measureText(entry.emoji);
    const left = m.actualBoundingBoxLeft;
    const wide = left + m.actualBoundingBoxRight || 100;
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 100;
    const k = size / Math.max(wide, tall);
    c.font = `${100 * k}px ${FONT}`;
    c.fillText(entry.emoji, (size - wide * k) / 2 + left * k, (size - tall * k) / 2 + m.actualBoundingBoxAscent * k);
    this.sprites.set(entry.id, s);
    return s;
  }

  draw() {
    const { ctx, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const front = [];
    for (const b of this.bodies) {
      if (b === this.hovered || b === this.held || b.target) front.push(b);
      else this.drawBody(b);
    }
    for (const b of front) this.drawBody(b);
    ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  drawBody(b) {
    const { ctx, dpr } = this;
    if (b.y < -b.r * 2) return;
    const cos = Math.cos(b.a) * dpr;
    const sin = Math.sin(b.a) * dpr;
    const r = b.r * b.scale;
    ctx.globalAlpha = b.alpha;
    ctx.setTransform(cos, sin, -sin, cos, b.x * dpr, b.y * dpr);
    ctx.drawImage(this.sprite(b.entry), -r, -r, r * 2, r * 2);
  }

  /* ---------- pointer ---------- */

  hit(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const b of this.bodies) {
      const d = Math.hypot(b.x - x, b.y - y) - b.r * b.scale;
      if (d < 4 && d < bestD) [best, bestD] = [b, d];
    }
    return best;
  }

  track(ev) {
    const box = this.canvas.getBoundingClientRect();
    this.pointer.x = ev.clientX - box.left;
    this.pointer.y = ev.clientY - box.top;
  }

  hover(body) {
    if (body === this.hovered) return;
    this.hovered = body;
    this.canvas.style.cursor = body ? "grab" : "";
    this.on.hover(body);
    this.wake();
  }

  listen() {
    const c = this.canvas;
    this.abort = new AbortController();
    const opts = { signal: this.abort.signal };
    let press = null;

    c.addEventListener("pointermove", (ev) => {
      this.track(ev);
      if (this.held) {
        if (press) press.far = Math.max(press.far, Math.hypot(ev.clientX - press.x, ev.clientY - press.y));
        if (press?.far > 6) this.on.hover(null);
        this.wake();
      } else if (ev.pointerType !== "touch") {
        this.hover(this.hit(this.pointer.x, this.pointer.y));
      }
    }, opts);

    c.addEventListener("pointerdown", (ev) => {
      if (ev.button) return;
      this.track(ev);
      const body = this.hit(this.pointer.x, this.pointer.y);
      if (!body) return;
      c.setPointerCapture(ev.pointerId);
      press = { x: ev.clientX, y: ev.clientY, far: 0, at: performance.now(), lifted: Boolean(body.target) };
      if (!body.target) this.held = body;
      press.body = body;
      c.style.cursor = "grabbing";
      this.wake();
    }, opts);

    const release = (ev) => {
      if (!press) return;
      const { body, far, at } = press;
      press = null;
      this.held = null;
      c.style.cursor = "";
      if (ev.type === "pointercancel") {
        // The browser took over to scroll, so this was never a throw.
        body.vx = body.vy = 0;
        this.hover(null);
      } else if (far <= 6 && performance.now() - at < 500) {
        if (!body.target) {
          body.vy = this.gravity === "flipped" ? 420 : -420;
          body.vx = 0;
          body.spin += 4;
        }
        this.on.pick(body.entry, ev.clientX, ev.clientY);
      } else if (far > 40) {
        this.on.throw(body.entry);
      }
      this.wake();
    };
    c.addEventListener("pointerup", release, opts);
    c.addEventListener("pointercancel", release, opts);
    c.addEventListener("pointerleave", () => !this.held && this.hover(null), opts);

    // On touch, a quick vertical swipe scrolls the page. Rest a finger on an emoji first and it is yours.
    c.addEventListener("touchmove", (ev) => {
      if (press && ev.cancelable && performance.now() - press.at > 140) ev.preventDefault();
    }, { ...opts, passive: false });
  }
}
