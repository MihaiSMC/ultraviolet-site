/*
 * Ultraviolet landing page: the moving picture in the hero.
 *
 * The still picture is plain HTML and CSS (the .still layer in index.html). This script
 * draws a moving version of the same picture on the canvas above it:
 *   - walls that keep flowing out of the well,
 *   - light that climbs the inner face of each wall,
 *   - a pearl that lifts and strikes every few seconds, sending light out through every wall,
 *   - an entrance on load: the pearl drops in and the walls come out of the dark.
 *
 * Nothing moves for visitors who ask their system to reduce motion: the canvas stays clear
 * and the still picture shows.
 */
(() => {
  'use strict';

  // Colours as [red, green, blue]
  const NIGHT = [18, 12, 36]; // page background, #120C24
  const LIT = [58, 42, 116]; // the wall nearest the well, #3A2A74
  const DIM = [21, 14, 41]; // the walls farthest out, #150E29
  const RIM = [99, 80, 184]; // the lit inner face of a wall
  const GLOW = [203, 190, 255]; // light, #CBBEFF
  const FLASH = [118, 88, 238]; // the face of a wall as light passes through it
  const BLUE = [118, 160, 255]; // about one climbing light in three

  // The walls keep one rhythm: each wall is the one inside it, pushed out and grown by GROW.
  // Distances are in units; one unit is 1px on a 1440 x 900 screen (--u in site.css).
  // A wall at depth x runs from K_IN * GROW^x - K_ZERO to K_OUT * GROW^x - K_ZERO units
  // outside the well, so depth 0 is the first wall (62 to 98 units out).
  const GROW = 1.3;
  const K_IN = 215.333;
  const K_OUT = 251.333;
  const K_ZERO = 153.333;
  const DEEP = 0.17; // thickness of the lit inner face, in depth
  const WALL = 40; // the wall of the well itself, in units
  const LIP = 6; // its lit inner lip, in units

  const BEAT = 7.5; // seconds between strikes
  const SPAN = 2.7; // seconds a wave of light takes to cross the walls and die out
  const FLOW = 3.2; // seconds for a wall to reach the place of the next one out
  const FIRST = 0.62; // seconds after load when the pearl lands
  const MAX_SCALE = 2; // device pixels per CSS pixel, at most
  const MAX_PIXELS = 8e6; // and never a bigger canvas than this

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, alpha) => {
    const rgb = Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]);
    return alpha == null ? 'rgb(' + rgb + ')' : 'rgba(' + rgb + ',' + clamp(alpha).toFixed(3) + ')';
  };
  // A fixed pseudo-random number in [0, 1) for wall n, so every wall keeps its own seams and lights.
  const hash = (n, k) => {
    const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  class Well {
    constructor(canvas) {
      this.cv = canvas;
      this.host = canvas.parentElement;
      this.running = false;
      this.reset(performance.now());
    }

    reset(now) {
      this.t0 = now;
      this.last = now;
      this.phase = 0; // how far the walls have flowed, in walls
      this.flow = 0; // clock of the climbing lights
      this.px = 0;
      this.py = 0;
      this.tx = 0;
      this.ty = 0;
      this.first = FIRST;
      this.hits = []; // times of the strikes still on screen
      this.nextHit = FIRST;
    }

    mount() {
      this.mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      this.onMq = () => {
        if (this.mq && this.mq.matches) this.stop();
        else this.start();
      };
      if (this.mq && this.mq.addEventListener) this.mq.addEventListener('change', this.onMq);
      this.onMq();
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        this.draw(now);
        this.raf = requestAnimationFrame(loop);
      };
      this.draw(this.last);
      this.raf = requestAnimationFrame(loop);
    }

    // Leaves the canvas clear, so the still picture underneath shows.
    stop() {
      this.running = false;
      cancelAnimationFrame(this.raf);
      const g = this.cv.getContext('2d');
      if (g) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, this.cv.width, this.cv.height);
      }
    }

    // The pointer shifts the point of view a little.
    aim(e) {
      const b = this.host.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) {
        this.tx = ((e.clientX - b.left) / b.width) * 2 - 1;
        this.ty = ((e.clientY - b.top) / b.height) * 2 - 1;
      }
    }

    rest() {
      this.tx = 0;
      this.ty = 0;
    }

    // A press anywhere in the picture strikes once more.
    strike() {
      if (!this.running) return;
      const T = (performance.now() - this.t0) / 1000;
      const lastHit = this.hits.length ? this.hits[this.hits.length - 1] : -9;
      if (T < this.first + 1 || T - lastHit < 0.7 || this.nextHit - T < 2.1) return;
      this.hits.push(T);
      this.nextHit = Math.max(this.nextHit, T + 5);
    }

    draw(now) {
      const c = this.cv;
      if (document.hidden) {
        this.last = now;
        return;
      }
      const host = this.host;
      const well = host.querySelector('[data-uv="well"]');
      const wall = host.querySelector('[data-uv="wall"]');
      const drop = host.querySelector('[data-uv="pearl"]');
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!well || !wall || !drop || w < 2 || h < 2) return;

      const scale = Math.min(window.devicePixelRatio || 1, MAX_SCALE, Math.sqrt(MAX_PIXELS / (w * h)));
      const W = Math.round(w * scale);
      const H = Math.round(h * scale);
      if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
      }
      const g = c.getContext('2d');
      if (!g) return;

      // The still picture gives the measures: the inside of the well, its wall, the pearl.
      const R0 = well.offsetWidth / 2;
      const u = (wall.offsetWidth - well.offsetWidth) / (WALL * 2);
      const cx = w / 2;
      const cy = well.offsetTop + well.offsetHeight - R0;
      if (!(u > 0)) return;

      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      const T = (now - this.t0) / 1000;

      // Strikes: the pearl lifts, drops, and light leaves through every wall in turn.
      if (T - this.nextHit > BEAT) this.nextHit = T;
      while (T >= this.nextHit) {
        this.hits.push(this.nextHit);
        this.nextHit += BEAT;
      }
      while (this.hits.length && T - this.hits[0] > 5) this.hits.shift();
      const waves = [];
      let surge = 0;
      let flash = 0;
      for (const hit of this.hits) {
        const a = T - hit;
        const q = a / SPAN;
        surge += Math.exp(-Math.pow((a - 0.45) / 0.5, 2));
        flash += Math.exp(-a * 5);
        if (q < 1) waves.push([-1.5 + (1 - Math.pow(1 - q, 1.7)) * 9.5, Math.pow(1 - q, 0.7)]);
      }
      // How much light a wall at depth x carries now. Between strikes a faint ripple keeps travelling out.
      const light = (x) => {
        let s = 0.15 * Math.pow(0.5 + 0.5 * Math.sin(6.2832 * (x / 3.2 - T / 3.4)), 3);
        for (const wave of waves) s += Math.exp(-Math.pow((x - wave[0]) / 0.8, 2)) * wave[1];
        return Math.min(1, s);
      };
      // Each strike also pushes everything along a little faster for a moment.
      this.phase += (dt / FLOW) * (1 + 1.25 * surge);
      this.flow += dt * (1 + 1.4 * surge);
      const tau = this.phase - Math.floor(this.phase);
      const born = Math.floor(this.phase);

      // On load the walls come out of the dark one after another, behind the first light.
      const since = T - this.first;
      const shown = (x) => (since >= 3.4 ? 1 : clamp((since * 5.4 - (x + 1.5)) / 1.5));

      // The point of view drifts a little by itself and follows the pointer.
      this.px += (this.tx - this.px) * 0.045;
      this.py += (this.ty - this.py) * 0.045;
      const ex = (this.px + 0.34 * Math.sin(T * 0.37)) * 13 * u;
      const ey = (this.py + 0.28 * Math.sin(T * 0.29 + 1.3)) * 8 * u;

      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.fillStyle = css(NIGHT);
      g.fillRect(0, 0, w, h);

      const top = -60;
      const far = Math.hypot(w / 2, h - cy) + 160 * u;
      const rad = (x, k) => R0 + u * (k * Math.pow(GROW, x) - K_ZERO);
      const shift = (x) => Math.pow(GROW, x) - 1 / GROW; // farther walls shift more with the point of view
      const fade = (x) => Math.pow(clamp((x + 1) / 5.5), 0.85);

      // The outline of a wall edge: down one side, round the foot, up the other.
      const trace = (x, k, back) => {
        const r = rad(x, k);
        const x0 = cx - ex * shift(x);
        const y0 = cy - ey * shift(x);
        if (!back) {
          g.moveTo(x0 - r, top);
          g.lineTo(x0 - r, y0);
          g.arc(x0, y0, r, Math.PI, 0, true);
          g.lineTo(x0 + r, top);
        } else {
          g.lineTo(x0 + r, top);
          g.lineTo(x0 + r, y0);
          g.arc(x0, y0, r, 0, Math.PI, false);
          g.lineTo(x0 - r, top);
        }
      };
      // A wall between two edges, and optionally its lit inner face.
      const slab = (x, k1, k2, face, side, thick) => {
        g.beginPath();
        trace(x, k2, false);
        trace(x, k1, true);
        g.closePath();
        g.fillStyle = face;
        g.fill();
        if (side) {
          g.beginPath();
          trace(x, k1, false);
          trace(x - thick, k1, true);
          g.closePath();
          g.fillStyle = side;
          g.fill();
        }
      };
      // One half of a wall's line, from the foot of the well up one side: the stretch between
      // two distances along it.
      const half = (x0, y0, r, a, b, side) => {
        const turn = (Math.PI / 2) * r;
        const ang = (d) => Math.PI / 2 - (side * d) / r;
        if (a < turn) {
          g.moveTo(x0 + r * Math.cos(ang(a)), y0 + r * Math.sin(ang(a)));
          g.arc(x0, y0, r, ang(a), ang(Math.min(b, turn)), side > 0);
          if (b > turn) g.lineTo(x0 + side * r, y0 - (b - turn));
        } else {
          g.moveTo(x0 + side * r, y0 - (a - turn));
          g.lineTo(x0 + side * r, y0 - (b - turn));
        }
      };
      // Light that climbs both sides at once: a sharp head and a tail that thins out behind it.
      const STEPS = 9;
      const climb = (x0, y0, r, width, s, len, colour, power) => {
        if (power < 0.02 || r <= 0) return;
        const all = (Math.PI / 2) * r + (y0 - top);
        const b = Math.min(1, s) * all;
        g.lineWidth = width;
        g.lineCap = 'butt';
        let under = 0;
        for (let j = 0; j < STEPS; j++) {
          const want = Math.min(0.999, power * Math.pow((j + 1) / STEPS, 1.9));
          const a = Math.max(0, s - len * (1 - j / STEPS)) * all;
          const alpha = 1 - (1 - want) / (1 - under);
          under = want;
          if (b - a < 0.5 || alpha < 0.004) continue;
          g.strokeStyle = css(colour, alpha);
          g.beginPath();
          half(x0, y0, r, a, b, 1);
          half(x0, y0, r, a, b, -1);
          g.stroke();
        }
      };
      // What each strike sends up a wall at depth x.
      const bursts = (x, x0, y0, r, width, gain) => {
        const f = (x + 1.5) / 9.5;
        if (f >= 1) return;
        const at = SPAN * (1 - Math.pow(1 - f, 1 / 1.7));
        const force = Math.pow(1 - at / SPAN, 0.7);
        for (const hit of this.hits) {
          const q = (T - hit - at) / 2.1;
          if (q <= 0 || q >= 1) continue;
          climb(x0, y0, r, width, 1.42 * (1 - Math.pow(1 - q, 2)), 0.36, GLOW, gain * force * Math.pow(1 - q, 0.55));
        }
      };

      // The walls, farthest first.
      for (let i = 11; i >= -1; i--) {
        const x = i + tau;
        const id = i - born;
        if (rad(x, K_IN) > far) continue;
        const t = fade(x);
        const gl = light(x);
        const vis = shown(x);
        if (vis <= 0) continue;
        const face = mix(NIGHT, mix(mix(LIT, DIM, t), FLASH, 0.6 * gl), vis);
        const side = mix(NIGHT, mix(mix(RIM, DIM, Math.min(1, t * 1.1)), GLOW, 0.85 * gl), vis);
        slab(x, K_IN, K_OUT, css(face), css(side), DEEP);

        // Thinner seams in the dark between two walls: no two gaps alike.
        if (hash(id, 1) < 0.72) {
          const k = 257 + 9 * hash(id, 2);
          const seamFace = mix(NIGHT, mix(mix(LIT, DIM, Math.min(1, t * 1.25 + 0.22)), FLASH, 0.5 * gl), vis);
          const seamSide = mix(NIGHT, mix(mix(RIM, DIM, Math.min(1, t * 1.2 + 0.2)), GLOW, 0.8 * gl), vis);
          slab(x, k, k + 2.2 + 4.2 * hash(id, 3), css(seamFace), css(seamSide), 0.05);
        }
        if (hash(id, 4) < 0.5) {
          const k = 270.5 + 6.5 * hash(id, 5);
          slab(x, k, k + 0.75, css(GLOW, vis * Math.min(1, 0.16 + 0.42 * (1 - t) + 0.5 * gl)), null, 0);
        }

        // Light on the lit inner face: two that wander up by themselves, and one for each strike.
        const xm = x - DEEP / 2;
        const r = (rad(x, K_IN) + rad(x - DEEP, K_IN)) / 2;
        const width = rad(x, K_IN) - rad(x - DEEP, K_IN);
        const x0 = cx - ex * shift(xm);
        const y0 = cy - ey * shift(xm);
        for (let n = 0; n < 2; n++) {
          const k = n * 10;
          if (hash(id, 7 + k) > 0.86) continue;
          const len = 0.14 + 0.2 * hash(id, 9 + k);
          const s = (hash(id, 10 + k) * (1 + len) + this.flow * (0.038 + 0.05 * hash(id, 8 + k))) % (1 + len);
          climb(x0, y0, r, width, s, len, hash(id, 11 + k) < 0.3 ? BLUE : GLOW, vis * (0.6 - 0.4 * t));
        }
        bursts(x, x0, y0, r, width, vis * (1 - 0.55 * t));
      }

      // The wall of the well itself does not move.
      const ring = (r, back) => {
        if (!back) {
          g.moveTo(cx - r, top);
          g.lineTo(cx - r, cy);
          g.arc(cx, cy, r, Math.PI, 0, true);
          g.lineTo(cx + r, top);
        } else {
          g.lineTo(cx + r, top);
          g.lineTo(cx + r, cy);
          g.arc(cx, cy, r, 0, Math.PI, false);
          g.lineTo(cx - r, top);
        }
      };
      const gw = light(-1);
      const mv = shown(-1.5);
      if (mv > 0) {
        g.beginPath();
        ring(R0 + WALL * u, false);
        ring(R0, true);
        g.closePath();
        g.fillStyle = css(mix(NIGHT, mix(LIT, FLASH, 0.6 * gw), mv));
        g.fill();
        g.beginPath();
        ring(R0, false);
        ring(R0 - LIP * u, true);
        g.closePath();
        g.fillStyle = css(mix(NIGHT, mix(RIM, GLOW, 0.85 * gw), mv));
        g.fill();
        bursts(-1.5, cx, cy, R0 - (LIP / 2) * u, LIP * u, mv);
      }

      // The pearl: it hangs, lifts before each strike, drops, and settles.
      const pr = drop.offsetWidth / 2;
      const restX = drop.offsetLeft;
      const restY = drop.offsetTop + pr;
      let dy = -Math.sin(T * 1.12) * pr * 0.05;
      let sx = 1;
      let sy = 1;
      if (T < this.first && this.hits.length === 0 && this.nextHit === this.first) {
        // the entrance: it falls in from above the picture
        const q = T / this.first;
        const from = -pr * 1.4 - restY;
        dy = from + (9 * u - from) * Math.pow(q, 2.2);
        sy = 1.07;
        sx = 0.96;
      } else {
        const lead = T - this.nextHit;
        if (lead > -1.8 && lead < 0) {
          if (lead < -0.2) {
            const q = (lead + 1.8) / 1.6;
            dy += -16 * u * q * q * (3 - 2 * q);
          } else {
            const q = (lead + 0.2) / 0.2;
            dy += -16 * u + 25 * u * q * q;
            sy = 1 + 0.05 * q;
            sx = 1 - 0.03 * q;
          }
        }
        if (this.hits.length) {
          const a = T - this.hits[this.hits.length - 1];
          const spring = Math.exp(-a * 4.4) * Math.cos(a * 13);
          dy += 9 * u * spring;
          sx += 0.075 * spring;
          sy -= 0.075 * spring;
        }
      }
      // The same four layers as the pearl in the logo: body, bounced light, edge, highlight.
      const stops = (gradient, list) => {
        for (const s of list) gradient.addColorStop(s[0], s[1]);
        return gradient;
      };
      const d = pr * 2;
      const lx = -pr;
      const ly = -pr;
      g.save();
      g.translate(restX - ex * 0.08, restY + dy - ey * 0.08);
      g.scale(sx, sy);
      g.beginPath();
      g.arc(0, 0, pr, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = stops(g.createRadialGradient(lx + 0.31 * d, ly + 0.23 * d, 0, lx + 0.37 * d, ly + 0.31 * d, 0.82 * d), [
        [0, '#E2D7FF'],
        [0.13, '#B9A2FF'],
        [0.34, '#8552FC'],
        [0.58, '#5826E2'],
        [0.8, '#3114A8'],
        [1, '#170961'],
      ]);
      g.fillRect(lx, ly, d, d);
      g.fillStyle = stops(g.createRadialGradient(lx + 0.76 * d, ly + 0.88 * d, 0, lx + 0.76 * d, ly + 0.88 * d, 0.38 * d), [
        [0, 'rgba(106,155,255,0.62)'],
        [1, 'rgba(106,155,255,0)'],
      ]);
      g.fillRect(lx, ly, d, d);
      g.fillStyle = stops(g.createRadialGradient(0, 0, 0, 0, 0, pr), [
        [0, 'rgba(14,5,64,0)'],
        [0.8, 'rgba(14,5,64,0)'],
        [1, 'rgba(14,5,64,0.34)'],
      ]);
      g.fillRect(lx, ly, d, d);
      g.fillStyle = stops(g.createRadialGradient(lx + 0.32 * d, ly + 0.24 * d, 0, lx + 0.32 * d, ly + 0.24 * d, 0.15 * d), [
        [0, 'rgba(255,255,255,1)'],
        [0.28, 'rgba(255,255,255,0.72)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
      g.fillRect(lx, ly, d, d);
      if (flash > 0.01) {
        g.fillStyle = css(GLOW, 0.3 * Math.min(1, flash));
        g.fillRect(lx, ly, d, d);
      }
      g.restore();
    }
  }

  const boot = () => {
    const stage = document.querySelector('.well');
    const canvas = stage && stage.querySelector('canvas');
    if (canvas && canvas.getContext) {
      const well = new Well(canvas);
      stage.addEventListener('pointermove', (e) => well.aim(e));
      stage.addEventListener('pointerleave', () => well.rest());
      stage.addEventListener('pointerdown', () => well.strike());
      well.mount();
    }
    // Links that have nowhere to go yet stay where they are.
    for (const link of document.querySelectorAll('a[href="#"]')) {
      link.addEventListener('click', (e) => e.preventDefault());
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
