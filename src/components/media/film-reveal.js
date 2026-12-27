import { makeCanvas, PAD, separate, filmStock } from './last-train-layers.js';

const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
// Only the feathered mask uses this small field. The illustration renders at device resolution.
const W = 144, H = 180;

class FilmReveal extends HTMLElement {
  connectedCallback() {
    const gold = this.querySelector('img');
    if (!gold || !this.dataset.silver) return;
    this.abort = new AbortController();
    const {signal} = this.abort;
    this.gold = gold;
    this.silver = new Image();
    this.silver.src = this.dataset.silver;
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.offsetX = this.offsetY = this.aimX = this.aimY = 0;
    this.active = this.pinned = false;
    this.x = this.tx = .32; this.y = this.ty = .35;
    this.elapsed = 0;
    this.frame = this.frame || (t => this.render(t));
    Promise.all([gold.decode(), this.silver.decode()]).then(() => {
      if (signal.aborted) return;
      this.out = makeCanvas(1, 1);
      this.temp = makeCanvas(1, 1);
      this.mask = makeCanvas(W, H);
      this.pixels = this.mask.createImageData(W, H);
      this.field = new Float32Array(W * H);
      // Fixed grain along the edge, so the edge does not flicker while stationary.
      this.noise = this.field.map((_, i) => {
        const u = i % W, v = Math.floor(i / W);
        return .009 * Math.sin(.26*u + .14*v) + .005 * Math.cos(.43*v - .28*u)
          + .005 * Math.sin(i * 123.42);
      });
      this.out.canvas.setAttribute('aria-hidden','true');
      this.append(this.out.canvas);
      this.resize();
      this.classList.add('film-ready');
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(this);
      const on = (node, type, fn) => node.addEventListener(type, fn, {signal});
      const hover = e => {
        if (this.motion.matches) return;
        if (e.pointerType === 'touch' && !this.drag) return;
        const b = this.getBoundingClientRect();
        const x = clamp((e.clientX-b.left)/b.width), y = clamp((e.clientY-b.top)/b.height);
        this.aimX = 2*x-1;
        this.aimY = 2*y-1;
        this.start();
        if (this.pinned) return;
        if (!this.active) { this.x = x; this.y = y; this.elapsed = 0; }
        if (Math.hypot(x-this.anchorX, y-this.anchorY) > .015 || !this.active) {
          this.elapsed = 0; this.anchorX = x; this.anchorY = y;
        }
        this.active = true; this.tx = x; this.ty = y; this.start();
      };
      on(this,'pointerenter',hover);
      on(this,'pointermove',hover);
      on(this,'pointerdown',e => {
        if (e.pointerType !== 'touch' || !e.isPrimary) return;
        this.drag = true;
        this.wasActive = this.active;
        hover(e);
      });
      on(this,'pointerup',e => {
        if (!this.drag || e.pointerType !== 'touch') return;
        this.drag = false;
        this.aimX = this.aimY = 0;
        this.start();
        if (this.wasActive || this.motion.matches) {
          this.active = !this.wasActive;
          this.start();
        }
      });
      on(this,'pointerleave',e => {
        if (e.pointerType !== 'touch') this.reset();
      });
      on(this,'pointercancel',() => this.reset());
      on(this,'click',e => {
        if (e.pointerType === 'touch') return;
        this.pinned = !this.pinned;
        this.active = this.pinned;
        this.start();
      });
      on(this,'keydown',e => {
        if (e.key === 'Escape') this.reset();
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.click(); }
      });
      on(this,'blur',() => { if (this.pinned) this.reset(); });
      on(window, 'blur', () => this.reset());
      on(this.motion, 'change', () => this.reset());
      this.tabIndex = 0;
      this.setAttribute('role', 'button');
      this.setAttribute('aria-label', this.dataset.label);
      this.reset();
    }).catch(() => {
      // The original image remains visible if a texture cannot be decoded.
      if (!signal.aborted) this.teardown();
    });
  }
  disconnectedCallback() { this.teardown(); }

  teardown() {
    this.removeAttribute('tabindex');
    this.removeAttribute('role');
    this.removeAttribute('aria-label');
    this.abort?.abort();
    this.observer?.disconnect();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.out?.canvas.remove();
    this.out = this.layers = this.composites = this.stock = null;
    this.classList.remove('film-ready');
  }
  resize() {
    const w = Math.min(this.gold.naturalWidth, Math.max(1, Math.round(this.clientWidth * devicePixelRatio)));
    if (this.sourceWidth === w && this.layers) return;
    this.sourceWidth = w;
    const h = Math.round(w * 1402 / 1122);
    const wide = Math.round(w * (1122 + PAD * 2) / 1122);
    this.layers = [separate(this.gold,w,false),separate(this.silver,w,true)];
    this.composites = [makeCanvas(wide,h),makeCanvas(wide,h)];
    this.stock = filmStock(wide,h,Math.max(1, w / this.clientWidth));
    for (const ctx of [this.out, this.temp]) {
      ctx.canvas.width = wide; ctx.canvas.height = h;
    }
    this.lastDraw = null;
    this.paint();
  }
  reset() {
    this.aimX = this.aimY = 0;
    this.elapsed = 0;
    this.active = this.pinned = this.drag = false;
    this.start();
  }
  start() {
    if (this.raf || !this.out) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  render(t) {
    this.raf = 0;
    const dt = Math.min(64, Math.max(1, t - this.last));
    this.last = t;
    this.elapsed += dt;
    const time = this.elapsed;
    const moving = this.active && !this.motion.matches && !this.pinned;
    const follow = 1 - Math.exp(-dt / 72);
    this.x += (this.tx - this.x) * follow;
    this.y += (this.ty - this.y) * follow;
    const fill = moving ? ease((time - 1450) / 1500) : Number(this.active);
    const enabled = !this.motion.matches;
    const ax = enabled ? this.aimX : 0, ay = enabled ? this.aimY : 0;
    const response = this.motion.matches ? 1 : 1 - Math.exp(-dt / 104);
    this.offsetX += (ax-this.offsetX)*response;
    this.offsetY += (ay-this.offsetY)*response;
    const settling = Math.abs(ax-this.offsetX)+Math.abs(ay-this.offsetY) > .002;
    if (!settling) { this.offsetX=ax; this.offsetY=ay; }
    const brush = moving && fill < 1;
    const up = this.motion.matches ? 1 : 1 - Math.exp(-dt / (moving ? 42 : 78));
    const down = this.motion.matches ? 1 : 1 - Math.exp(-dt / (moving ? 195 : 136));
    let changing = false;
    for (let i = 0; i < this.field.length; i++) {
      let target = fill;
      if (brush) {
        const dx = (i % W + .5) / W - this.x;
        const dy = ((Math.floor(i / W) + .5) / H - this.y) * 1.25;
        const a = (dx - dy) * .49, b = (dx + dy) * .78;
        const d = Math.sqrt(a*a + b*b) + this.noise[i];
        target = ease((.43 + fill*1.55 - d) / .27);
      }
      const before = this.field[i];
      let value = before + (target-before) * (target > before ? up : down);
      if (Math.abs(target-value) < .003) value = target;
      else changing = true;
      this.field[i] = value;
      this.pixels.data[i*4+3] = Math.round(value*255);
    }
    this.paint();
    if (settling || changing ||  (moving && fill < 1)) this.raf = requestAnimationFrame(this.frame);
  }
  paint() {
    const {out, temp, mask} = this;
    const {width:w, height:h} = out.canvas;
    const width = this.sourceWidth;
    const margin = (w-width)/2;
    const x = this.offsetX, y = this.offsetY;
    const scale = width / 560;
    // The nearest cel leads. The distant train recedes in the opposite direction.
    if (!this.lastDraw || this.lastDraw[0] !== x || this.lastDraw[1] !== y) {
      this.lastDraw = [x,y];
      this.composites.forEach((ctx,k)=>{
        ctx.clearRect(0,0,w,h);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0,0,w,Math.floor(h*1349/1402));
        ctx.clip();
        const speeds = [-3,4,8];
        this.layers[k].forEach((layer,i)=>{
          const d = speeds[i] * scale;
          ctx.drawImage(layer,margin + d*x,d*y*.66);
        });
        ctx.restore();
      });
    }
    mask.putImageData(this.pixels, 0, 0);
    // Complementary premultiplied contributions preserve transparency at the silhouette.
    for (const ctx of [out, temp]) {
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(this.composites[ctx === out ? 0 : 1].canvas, 0, 0);
      ctx.globalCompositeOperation = ctx === out ? 'destination-out' : 'destination-in';
      ctx.drawImage(mask.canvas, 0, 0, w, h);
    }
    out.globalCompositeOperation = 'lighter';
    out.drawImage(temp.canvas, 0, 0);
    out.globalCompositeOperation = 'source-atop';
    out.drawImage(this.stock, 0, 0, w, h);
  }
}

if (!customElements.get('film-reveal')) customElements.define('film-reveal', FilmReveal);
