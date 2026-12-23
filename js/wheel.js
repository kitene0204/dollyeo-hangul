// SVG 룰렛. 바늘은 위(12시)에 있다.
const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs, parent) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.appendChild(n);
  return n;
};
const xy = (deg, r) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)];

export class Wheel {
  constructor(host, kind) {
    this.host = host; this.kind = kind; this.angle = 0; this.items = [];
  }

  setItems(items) {
    this.items = items; this.angle = 0;
    this.host.textContent = '';
    const svg = el('svg', { viewBox: '-110 -116 220 228', class: `wheel ${this.kind}`, 'aria-hidden': 'true' }, this.host);
    this.g = el('g', { class: 'rotor' }, svg);
    const n = items.length, step = 360 / n;
    const size = Math.max(9, Math.min(28, 430 / n));
    items.forEach((it, i) => {
      const a0 = i * step - step / 2, a1 = a0 + step;
      const cls = `slice s${i % 2}${n % 2 && i === n - 1 ? ' s2' : ''}`;
      if (n === 1) el('circle', { r: 100, class: cls }, this.g);
      else {
        const [x0, y0] = xy(a0, 100), [x1, y1] = xy(a1, 100);
        el('path', { d: `M0 0L${x0} ${y0}A100 100 0 ${step > 180 ? 1 : 0} 1 ${x1} ${y1}Z`, class: cls }, this.g);
      }
      const t = el('text', { x: 0, y: -80 + size * 0.35, 'font-size': it ? size : size * 0.7, transform: `rotate(${i * step})` }, this.g);
      t.textContent = it || '없음';
    });
    el('circle', { r: 103, class: 'rim' }, svg);
    el('circle', { r: 26, class: 'hub' }, svg);
    this.label = el('text', { class: 'hubtext', y: 11, 'font-size': 30 }, svg);
    this.label.textContent = '?';
    el('path', { d: 'M-11 -114L11 -114L0 -91Z', class: 'needle' }, svg);
  }

  spin(value, ms) {
    const i = this.items.indexOf(value);
    const step = 360 / this.items.length;
    const jitter = this.items.length > 1 ? (Math.random() - 0.5) * step * 0.6 : 0;
    const target = (360 - i * step + jitter + 360) % 360;
    const now = ((this.angle % 360) + 360) % 360;
    if (this.items.length > 1) this.angle += 360 * 4 + ((target - now + 360) % 360);
    this.label.textContent = '?';
    this.g.style.transition = `transform ${ms}ms cubic-bezier(.12,.7,.15,1)`;
    this.g.style.transform = `rotate(${this.angle}deg)`;
    return new Promise((res) => setTimeout(() => {
      this.label.textContent = value || '×';
      res();
    }, ms));
  }
}
