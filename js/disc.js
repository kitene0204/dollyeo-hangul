// 할핀으로 꽂아 만든 ‘빙글빙글 글자판’: 바깥판(글자)과 안쪽판(받침)을 손가락으로 돌린다.
const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs, parent, text) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  parent?.appendChild(n);
  return n;
};
const xy = (deg, r) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)];

export function makeDisc(host, outer, inner, onChange, onTick) {
  host.textContent = '';
  const svg = el('svg', { viewBox: '-160 -172 320 334', class: 'disc', role: 'img', 'aria-label': '빙글빙글 글자판' }, host);
  const rings = [
    { items: outer, r: 155, tr: 125, size: 26, cls: 'cho' },
    { items: inner, r: 96, tr: 68, size: 28, cls: 'jong' },
  ].map((ring) => {
    const g = el('g', { class: `ring ${ring.cls}` }, svg);
    const n = ring.items.length, step = 360 / n;
    el('circle', { r: ring.r, class: 'base' }, g);
    ring.items.forEach((it, i) => {
      if (n > 1) { const [x, y] = xy(i * step + step / 2, ring.r); el('line', { x1: 0, y1: 0, x2: x, y2: y }, g); }
      el('text', { y: -ring.tr + ring.size * 0.35, 'font-size': ring.size, transform: `rotate(${i * step})` }, g, it);
    });
    return { ...ring, g, step, angle: 0, index: 0 };
  });
  el('circle', { r: 36, class: 'pin' }, svg);
  el('circle', { r: 7, class: 'pinhead' }, svg);
  el('path', { d: 'M-14 -170L14 -170L0 -146Z', class: 'needle' }, svg);

  const set = (ring, angle, snap) => {
    ring.angle = snap ? Math.round(angle / ring.step) * ring.step : angle;
    ring.g.style.transition = snap ? 'transform .25s' : 'none';
    ring.g.style.transform = `rotate(${ring.angle}deg)`;
    const n = ring.items.length;
    const index = ((Math.round(-ring.angle / ring.step) % n) + n) % n;
    if (index !== ring.index) { ring.index = index; onTick?.(); }
  };
  const value = () => rings.map((r) => r.items[r.index]);

  let drag = null;
  const polar = (e) => {
    const m = svg.getScreenCTM().inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { deg: (Math.atan2(p.x, -p.y) * 180) / Math.PI, r: Math.hypot(p.x, p.y) };
  };
  svg.addEventListener('pointerdown', (e) => {
    const p = polar(e);
    const ring = p.r <= rings[1].r ? rings[1] : rings[0];
    drag = { ring, last: p.deg };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const { deg } = polar(e);
    const delta = ((deg - drag.last + 540) % 360) - 180;
    drag.last = deg;
    set(drag.ring, drag.ring.angle + delta, false);
  });
  const end = () => {
    if (!drag) return;
    set(drag.ring, drag.ring.angle, true);
    drag = null;
    onChange(...value());
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  onChange(...value());
  return {
    turn(which, dir) { set(rings[which], rings[which].angle - dir * rings[which].step, true); onChange(...value()); },
  };
}
